<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PledgeStatus;
use App\Enums\StockMovementType;
use App\Exceptions\InvalidPledgeTransition;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\PledgeEvent;
use App\Models\Posko;
use App\Models\PoskoNeed;
use App\Models\StockMovement;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use LogicException;

/**
 * Semua perubahan klaim bantuan (PRD F4.2–F4.3). Setiap operasi berjalan
 * dalam satu transaksi dan langsung menghitung ulang kebutuhan posko,
 * sehingga "kurang" di layar orang lain berkurang saat itu juga.
 */
final class PledgeService
{
    /** Klaim "diklaim" tanpa perubahan selama ini otomatis batal (F4.3 AC3). */
    public const EXPIRE_AFTER_HOURS = 48;

    /** Toleransi pembulatan desimal saat membandingkan qty dengan kekurangan. */
    private const EPSILON = 0.0005;

    public function __construct(private readonly PoskoNeedsRepository $needs) {}

    /**
     * Relawan mengklaim sebagian/seluruh kekurangan satu barang di satu posko.
     *
     * @throws ValidationException jika posko belum terverifikasi atau qty > kekurangan
     */
    public function claim(
        User $volunteer,
        Posko $posko,
        Item $item,
        float $qty,
        ?CarbonImmutable $eta = null,
        ?string $note = null,
    ): Pledge {
        if (! $posko->isVerified()) {
            throw ValidationException::withMessages(['posko_id' => 'Posko ini belum terverifikasi.']);
        }

        return DB::transaction(function () use ($volunteer, $posko, $item, $qty, $eta, $note): Pledge {
            // Kunci baris kebutuhan: klaim lain untuk posko × barang yang sama
            // menunggu sampai transaksi ini selesai (PRD F4.2 AC2).
            $need = PoskoNeed::query()
                ->where('posko_id', $posko->id)
                ->where('item_id', $item->id)
                ->lockForUpdate()
                ->first();

            $shortage = $need->shortage_qty ?? 0.0;

            if ($qty > $shortage + self::EPSILON) {
                throw ValidationException::withMessages([
                    'qty' => $shortage > 0
                        ? 'Jumlah melebihi kekurangan saat ini ('.$this->formatQty($shortage, $item->unit).').'
                        : 'Kebutuhan barang ini sudah terpenuhi.',
                ]);
            }

            $pledge = Pledge::create([
                'uuid' => (string) Str::uuid(),
                'posko_id' => $posko->id,
                'item_id' => $item->id,
                'volunteer_id' => $volunteer->id,
                'qty' => $qty,
                'status' => PledgeStatus::Diklaim,
                'eta' => $eta,
                'note' => $note,
            ]);

            $this->logEvent($pledge, null, PledgeStatus::Diklaim, $volunteer);

            // Hitung ulang DI DALAM transaksi: klaim berikutnya (yang menunggu
            // lock) membaca kekurangan yang sudah dikurangi klaim ini.
            $this->needs->recalculate($posko);

            return $pledge;
        });
    }

    /**
     * Pindahkan status klaim sesuai state machine `PledgeStatus`.
     *
     * @param  User|null  $actor  null = sistem (scheduler)
     * @param  float|null  $receivedQty  hanya untuk `diterima`; default = qty klaim
     * @param  string|null  $stockUuid  uuid stock movement dari HP (konfirmasi offline, idempoten)
     *
     * @throws InvalidPledgeTransition
     */
    public function transition(
        Pledge $pledge,
        PledgeStatus $to,
        ?User $actor,
        ?string $cancelReason = null,
        ?float $receivedQty = null,
        ?string $stockUuid = null,
        ?CarbonImmutable $at = null,
    ): Pledge {
        return DB::transaction(function () use ($pledge, $to, $actor, $cancelReason, $receivedQty, $stockUuid, $at): Pledge {
            // Baca ulang dengan lock: status bisa sudah diubah orang lain.
            $locked = Pledge::query()->lockForUpdate()->findOrFail($pledge->id);
            $from = $locked->status;

            if (! $from->canTransitionTo($to)) {
                throw InvalidPledgeTransition::between($from, $to);
            }

            $now = $at ?? CarbonImmutable::now();
            $locked->status = $to;

            match ($to) {
                PledgeStatus::Dikirim => $locked->shipped_at = $now,
                PledgeStatus::Diterima => $this->markReceived($locked, $actor, $receivedQty, $stockUuid, $now),
                PledgeStatus::Batal => $this->markCancelled($locked, $actor, $cancelReason, $now),
                // tidak pernah tercapai: tidak ada transisi kembali ke diklaim
                PledgeStatus::Diklaim => null,
            };

            $locked->save();
            $this->logEvent($locked, $from, $to, $actor);
            $this->needs->recalculate($locked->posko);

            return $locked;
        });
    }

    /**
     * Batalkan klaim `diklaim` yang tidak berubah > 48 jam (dipanggil scheduler).
     *
     * @return int jumlah klaim yang dibatalkan
     */
    public function expireStale(?CarbonImmutable $now = null): int
    {
        $now ??= CarbonImmutable::now();

        $stale = Pledge::query()
            ->where('status', PledgeStatus::Diklaim->value)
            ->where('updated_at', '<', $now->subHours(self::EXPIRE_AFTER_HOURS))
            ->get();

        foreach ($stale as $pledge) {
            $this->transition($pledge, PledgeStatus::Batal, null, Pledge::CANCEL_REASON_EXPIRED, at: $now);
        }

        return $stale->count();
    }

    private function markReceived(Pledge $pledge, ?User $actor, ?float $receivedQty, ?string $stockUuid, CarbonImmutable $now): void
    {
        // Penerimaan selalu dikonfirmasi orang (petugas/koordinator), bukan sistem.
        if ($actor === null) {
            throw new LogicException('Konfirmasi penerimaan membutuhkan pengguna.');
        }

        $qty = $receivedQty ?? $pledge->qty;

        if ($qty < 0) {
            throw ValidationException::withMessages(['received_qty' => 'Jumlah diterima tidak boleh negatif.']);
        }

        $pledge->received_qty = $qty;
        $pledge->received_at = $now;
        $pledge->shipped_at ??= $now;

        // Barang yang diterima menambah stok posko (append-only).
        if ($qty > 0) {
            StockMovement::create([
                'uuid' => $stockUuid ?? (string) Str::uuid(),
                'posko_id' => $pledge->posko_id,
                'item_id' => $pledge->item_id,
                'type' => StockMovementType::Masuk,
                'qty' => $qty,
                'pledge_id' => $pledge->id,
                'recorded_by' => $actor->id,
                'note' => 'Bantuan diterima dari klaim relawan',
                // waktu kejadian (bisa dari HP offline) vs waktu tiba di server
                'recorded_at' => $now,
                'synced_at' => CarbonImmutable::now(),
            ]);
        }
    }

    private function markCancelled(Pledge $pledge, ?User $actor, ?string $reason, CarbonImmutable $now): void
    {
        $pledge->cancelled_at = $now;
        $pledge->cancel_reason = $reason ?? match (true) {
            $actor === null => Pledge::CANCEL_REASON_EXPIRED,
            $actor->id === $pledge->volunteer_id => Pledge::CANCEL_REASON_RELAWAN,
            default => Pledge::CANCEL_REASON_KOORDINATOR,
        };
    }

    private function logEvent(Pledge $pledge, ?PledgeStatus $from, PledgeStatus $to, ?User $actor): void
    {
        PledgeEvent::create([
            'pledge_id' => $pledge->id,
            'from_status' => $from,
            'to_status' => $to,
            'user_id' => $actor?->id,
        ]);
    }

    private function formatQty(float $qty, string $unit): string
    {
        return number_format($qty, fmod($qty, 1.0) === 0.0 ? 0 : 1, ',', '.').' '.$unit;
    }
}
