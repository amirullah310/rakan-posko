<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PledgeStatus;
use App\Enums\StockMovementType;
use App\Enums\SyncRejectionCode;
use App\Exceptions\InvalidPledgeTransition;
use App\Jobs\RecalculatePoskoNeeds;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Models\SyncBatch;
use App\Models\User;
use App\Services\Sync\SyncResult;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

/**
 * Memproses data yang dikirim PWA saat sinyal kembali (PRD §12.5).
 *
 * Prinsip:
 * - IDEMPOTEN: setiap record punya uuid dari HP. uuid yang sudah ada dihitung
 *   "duplicates" dan tidak membuat baris baru, jadi aman dikirim ulang.
 * - APPEND-ONLY: laporan dan stok hanya ditambah, tidak pernah di-update.
 * - Satu transaksi DB per request.
 * - Satu record salah ditolak sendiri tanpa menggagalkan record lain.
 */
final class SyncService
{
    /** Toleransi jam HP yang lebih cepat dari server. */
    public const MAX_CLOCK_SKEW_MINUTES = 10;

    /** Batas atas angka per kategori pengungsi (PRD F1.3). */
    public const MAX_PER_CATEGORY = 10000;

    /** Batas atas qty pergerakan stok, mencegah input absurd. */
    public const MAX_STOCK_QTY = 1000000;

    /** @var array<int, Posko|null> */
    private array $poskoCache = [];

    public function __construct(
        private readonly StockLedger $ledger,
        private readonly PledgeService $pledges,
    ) {}

    /**
     * @param  array{device_id: string, client_sent_at?: string|null, reports?: list<array<string, mixed>>, stock_movements?: list<array<string, mixed>>, pledge_confirmations?: list<array<string, mixed>>}  $payload
     */
    public function process(User $user, array $payload, ?CarbonImmutable $now = null): SyncResult
    {
        $now ??= CarbonImmutable::now();
        $result = new SyncResult;

        DB::transaction(function () use ($user, $payload, $now, $result): void {
            $batch = SyncBatch::create([
                'device_id' => $payload['device_id'],
                'user_id' => $user->id,
                'posko_id' => $user->posko?->id,
                'client_sent_at' => isset($payload['client_sent_at'])
                    ? CarbonImmutable::parse($payload['client_sent_at'])->utc()
                    : null,
            ]);

            foreach ($payload['reports'] ?? [] as $record) {
                $this->processReport($user, $record, $batch, $now, $result);
            }

            foreach ($payload['stock_movements'] ?? [] as $record) {
                $this->processStockMovement($user, $record, $batch, $now, $result);
            }

            foreach ($payload['pledge_confirmations'] ?? [] as $record) {
                $this->processPledgeConfirmation($user, $record, $now, $result);
            }

            $batch->forceFill([
                'received' => $result->received(),
                'accepted' => count($result->accepted),
                'duplicates' => count($result->duplicates),
                'rejected' => count($result->rejected),
            ])->save();
        });

        // Setelah commit: hitung ulang kebutuhan posko yang datanya berubah.
        foreach (array_keys($result->affectedPoskoIds) as $poskoId) {
            RecalculatePoskoNeeds::dispatch($poskoId);
        }

        return $result;
    }

    /**
     * @param  array<string, mixed>  $record
     */
    private function processReport(User $user, array $record, SyncBatch $batch, CarbonImmutable $now, SyncResult $result): void
    {
        $uuid = (string) $record['uuid'];

        if (PoskoReport::where('uuid', $uuid)->exists()) {
            $result->duplicate($uuid);

            return;
        }

        $max = self::MAX_PER_CATEGORY;
        $validator = Validator::make($record, [
            'posko_id' => ['required', 'integer'],
            'dewasa' => ['required', 'integer', 'min:0', "max:{$max}"],
            'anak' => ['required', 'integer', 'min:0', "max:{$max}"],
            'balita' => ['required', 'integer', 'min:0', "max:{$max}"],
            'bayi' => ['required', 'integer', 'min:0', "max:{$max}"],
            'ibu_hamil' => ['required', 'integer', 'min:0', "max:{$max}"],
            'lansia' => ['required', 'integer', 'min:0', "max:{$max}"],
            'disabilitas' => ['required', 'integer', 'min:0', "max:{$max}"],
            'note' => ['nullable', 'string', 'max:500'],
            'recorded_at' => ['required', 'date'],
        ]);

        if ($validator->fails()) {
            $result->reject($uuid, SyncRejectionCode::Validation, $validator->errors()->first());

            return;
        }

        $total = (int) $record['dewasa'] + (int) $record['anak'] + (int) $record['balita']
            + (int) $record['bayi'] + (int) $record['ibu_hamil'] + (int) $record['lansia'];

        if ((int) $record['disabilitas'] > $total) {
            $result->reject($uuid, SyncRejectionCode::Validation, 'Jumlah disabilitas tidak boleh melebihi total pengungsi.');

            return;
        }

        $posko = $this->authorizedPosko($user, (int) $record['posko_id'], $uuid, $result);
        $recordedAt = $this->recordedAt((string) $record['recorded_at'], $now, $uuid, $result);

        if ($posko === null || $recordedAt === null) {
            return;
        }

        PoskoReport::create([
            'uuid' => $uuid,
            'posko_id' => $posko->id,
            'reported_by' => $user->id,
            'dewasa' => (int) $record['dewasa'],
            'anak' => (int) $record['anak'],
            'balita' => (int) $record['balita'],
            'bayi' => (int) $record['bayi'],
            'ibu_hamil' => (int) $record['ibu_hamil'],
            'lansia' => (int) $record['lansia'],
            'disabilitas' => (int) $record['disabilitas'],
            'note' => $record['note'] ?? null,
            'recorded_at' => $recordedAt,
            'synced_at' => $now,
            'sync_batch_id' => $batch->id,
        ]);

        // last_report_at = recorded_at terbesar; laporan lama yang telat tidak memundurkannya
        if ($posko->last_report_at === null || $recordedAt->greaterThan($posko->last_report_at)) {
            $posko->forceFill(['last_report_at' => $recordedAt])->save();
        }

        $result->accept($uuid, $posko->id);
    }

    /**
     * @param  array<string, mixed>  $record
     */
    private function processStockMovement(User $user, array $record, SyncBatch $batch, CarbonImmutable $now, SyncResult $result): void
    {
        $uuid = (string) $record['uuid'];

        if (StockMovement::where('uuid', $uuid)->exists()) {
            $result->duplicate($uuid);

            return;
        }

        $validator = Validator::make($record, [
            'posko_id' => ['required', 'integer'],
            'item_id' => ['required', 'integer', 'exists:items,id'],
            'type' => ['required', Rule::enum(StockMovementType::class)],
            'qty' => ['required', 'numeric', 'not_in:0', 'min:-'.self::MAX_STOCK_QTY, 'max:'.self::MAX_STOCK_QTY],
            'note' => ['nullable', 'string', 'max:255'],
            'recorded_at' => ['required', 'date'],
        ]);

        if ($validator->fails()) {
            $result->reject($uuid, SyncRejectionCode::Validation, $validator->errors()->first());

            return;
        }

        $type = StockMovementType::from((string) $record['type']);
        $qty = (float) $record['qty'];

        // Hanya koreksi yang boleh negatif; masuk/keluar selalu positif (tanda dari tipe).
        if ($type !== StockMovementType::Koreksi && $qty < 0) {
            $result->reject($uuid, SyncRejectionCode::Validation, 'Jumlah harus lebih dari 0.');

            return;
        }

        $posko = $this->authorizedPosko($user, (int) $record['posko_id'], $uuid, $result);
        $recordedAt = $this->recordedAt((string) $record['recorded_at'], $now, $uuid, $result);

        if ($posko === null || $recordedAt === null) {
            return;
        }

        StockMovement::create([
            'uuid' => $uuid,
            'posko_id' => $posko->id,
            'item_id' => (int) $record['item_id'],
            'type' => $type,
            'qty' => $qty,
            'recorded_by' => $user->id,
            'note' => $record['note'] ?? null,
            'recorded_at' => $recordedAt,
            'synced_at' => $now,
            'sync_batch_id' => $batch->id,
        ]);

        if ($type === StockMovementType::Keluar) {
            $this->warnIfNegative($posko, (int) $record['item_id'], $uuid);
        }

        $result->accept($uuid, $posko->id);
    }

    /**
     * Petugas mengonfirmasi bantuan diterima saat offline (PRD §12.5 langkah 4).
     * uuid konfirmasi dipakai sebagai uuid stock movement → kiriman ulang
     * dikenali sebagai duplikat.
     *
     * @param  array<string, mixed>  $record
     */
    private function processPledgeConfirmation(User $user, array $record, CarbonImmutable $now, SyncResult $result): void
    {
        $uuid = (string) $record['uuid'];

        if (StockMovement::where('uuid', $uuid)->exists()) {
            $result->duplicate($uuid);

            return;
        }

        $validator = Validator::make($record, [
            'pledge_uuid' => ['required', 'uuid'],
            // "tidak ada yang datang" = batalkan klaim, bukan diterima 0
            'received_qty' => ['required', 'numeric', 'gt:0', 'max:'.self::MAX_STOCK_QTY],
            'recorded_at' => ['required', 'date'],
        ]);

        if ($validator->fails()) {
            $result->reject($uuid, SyncRejectionCode::Validation, $validator->errors()->first());

            return;
        }

        $pledge = Pledge::with('posko')->where('uuid', (string) $record['pledge_uuid'])->first();

        if ($pledge === null) {
            $result->reject($uuid, SyncRejectionCode::Validation, 'Klaim bantuan tidak ditemukan.');

            return;
        }

        if (Gate::forUser($user)->denies('confirmReceived', $pledge)) {
            $result->reject($uuid, SyncRejectionCode::Forbidden, 'Anda tidak berhak mengonfirmasi bantuan untuk posko ini.');

            return;
        }

        $recordedAt = $this->recordedAt((string) $record['recorded_at'], $now, $uuid, $result);

        if ($recordedAt === null) {
            return;
        }

        try {
            $this->pledges->transition(
                $pledge,
                PledgeStatus::Diterima,
                $user,
                receivedQty: (float) $record['received_qty'],
                stockUuid: $uuid,
                at: $recordedAt,
            );
        } catch (InvalidPledgeTransition $e) {
            // mis. klaim sudah dibatalkan relawan, atau sudah dikonfirmasi lewat web
            $result->reject($uuid, SyncRejectionCode::InvalidTransition, $e->getMessage());

            return;
        }

        $result->accept($uuid, $pledge->posko_id);
    }

    private function authorizedPosko(User $user, int $poskoId, string $uuid, SyncResult $result): ?Posko
    {
        $posko = $this->poskoCache[$poskoId] ??= Posko::find($poskoId);

        if ($posko === null || Gate::forUser($user)->denies('submitData', $posko)) {
            $result->reject($uuid, SyncRejectionCode::Forbidden, 'Anda tidak berhak mengirim data untuk posko ini.');

            return null;
        }

        return $posko;
    }

    /**
     * Waktu kejadian dari HP, disimpan UTC. Ditolak bila jauh di masa depan (jam HP salah).
     */
    private function recordedAt(string $value, CarbonImmutable $now, string $uuid, SyncResult $result): ?CarbonImmutable
    {
        $recordedAt = CarbonImmutable::parse($value)->utc();

        if ($recordedAt->greaterThan($now->addMinutes(self::MAX_CLOCK_SKEW_MINUTES))) {
            $result->reject($uuid, SyncRejectionCode::ClockSkew, 'Waktu di HP lebih cepat dari waktu server. Periksa jam HP.');

            return null;
        }

        return $recordedAt;
    }

    /**
     * Server tetap menerima "keluar" walau membuat stok negatif (urutan sinkron
     * bisa berbeda dari urutan kejadian), tetapi mencatatnya di log (PRD F1.4 AC2).
     */
    private function warnIfNegative(Posko $posko, int $itemId, string $uuid): void
    {
        $stock = $this->ledger->available($posko)[$itemId] ?? 0.0;

        if ($stock < 0) {
            Log::warning('stock_negative', [
                'posko_id' => $posko->id,
                'item_id' => $itemId,
                'stock' => $stock,
                'movement_uuid' => $uuid,
            ]);
        }
    }
}
