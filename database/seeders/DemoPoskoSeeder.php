<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\ItemConsumption;
use App\Enums\PledgeStatus;
use App\Enums\StockMovementType;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\PledgeEvent;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\NeedCalculator;
use App\Services\Needs\RefugeeCounts;
use Carbon\CarbonImmutable;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Posko demo + riwayat laporan, stok, dan klaim (PRD §16.2–16.3).
 *
 * Data dibuat deterministik (tanpa angka acak) agar distribusi status setelah
 * recalculation selalu: 3 merah, 1 tidak_melapor, 3 kuning, 5 hijau.
 * Stok di-seed sebagai "cukup untuk X hari" per item; status tetap dihitung
 * oleh NeedCalculator (lewat posko:recalculate di DatabaseSeeder).
 */
final class DemoPoskoSeeder extends Seeder
{
    /**
     * Stok awal per skenario: berapa hari kebutuhan harian yang tersedia
     * (item harian), atau berapa bagian kebutuhan yang sudah terpenuhi (item sekali).
     *
     * @var array<string, array{harian: float, sekali: float, override?: array<string, float>}>
     */
    private const SCENARIO_STOCK = [
        'hijau' => ['harian' => 4.0, 'sekali' => 1.0],
        'kuning' => ['harian' => 4.0, 'sekali' => 0.6, 'override' => ['AIR_BERSIH' => 2.0]],
        'merah' => ['harian' => 4.0, 'sekali' => 0.4, 'override' => ['AIR_BERSIH' => 0.5, 'BERAS' => 2.0]],
        'merah_utama' => ['harian' => 4.0, 'sekali' => 0.5, 'override' => ['POPOK' => 0.3, 'MPASI' => 0.4, 'AIR_BERSIH' => 2.5]],
        'tidak_melapor' => ['harian' => 1.5, 'sekali' => 0.5],
        'belum_verifikasi' => ['harian' => 0.0, 'sekali' => 0.0],
    ];

    private CarbonImmutable $now;

    /** @var Collection<string, Item> */
    private Collection $items;

    /** @var array<string, Posko> */
    private array $poskos = [];

    public function run(): void
    {
        $this->now = CarbonImmutable::now()->startOfMinute();
        $this->items = Item::all()->keyBy('code');

        /** @var list<array{name: string, kabupaten: string, kecamatan: string, gampong: string, lat: float, lng: float, petugas: string, scenario: string, counts: list<int>}> $rows */
        $rows = require __DIR__.'/data/poskos.php';

        foreach ($rows as $index => $row) {
            $this->poskos[$row['scenario'].'#'.$index] = $this->seedPosko($row);
        }

        $this->seedPledges();
    }

    /**
     * @param  array{name: string, kabupaten: string, kecamatan: string, gampong: string, lat: float, lng: float, petugas: string, scenario: string, counts: list<int>}  $row
     */
    private function seedPosko(array $row): Posko
    {
        $petugas = User::where('email', $row['petugas'])->firstOrFail();
        $unverified = $row['scenario'] === 'belum_verifikasi';

        $posko = Posko::updateOrCreate(['name' => $row['name']], [
            'kabupaten' => $row['kabupaten'],
            'kecamatan' => $row['kecamatan'],
            'gampong' => $row['gampong'],
            'lat' => $row['lat'],
            'lng' => $row['lng'],
            'petugas_id' => $petugas->id,
            'verified_at' => $unverified ? null : $this->now->subDays(5),
            'rejected_at' => null,
        ]);

        $counts = array_combine(
            ['dewasa', 'anak', 'balita', 'bayi', 'ibu_hamil', 'lansia', 'disabilitas'],
            $row['counts'],
        );

        $this->seedReports($posko, $petugas, $counts, $row['scenario']);

        if (! $unverified) {
            $this->seedStock($posko, $petugas, $counts, $row['scenario']);
        }

        return $posko;
    }

    /**
     * 2–4 laporan dalam 3 hari terakhir; laporan terbaru memakai komposisi di data file.
     *
     * @param  array<string, int>  $counts
     */
    private function seedReports(Posko $posko, User $petugas, array $counts, string $scenario): void
    {
        // Jam sejak laporan, dari terbaru ke terlama
        $hoursAgo = match ($scenario) {
            'tidak_melapor' => [30, 54],
            'belum_verifikasi' => [6, 30],
            'merah_utama' => [2, 20, 44, 66],
            default => [1 + ($posko->id % 6), 22, 46],
        };

        foreach ($hoursAgo as $step => $hours) {
            // Laporan lama: jumlah pengungsi sedikit lebih kecil (pengungsi terus bertambah)
            $factor = 1 - $step * 0.1;
            $data = array_map(fn (int $value): int => (int) round($value * $factor), $counts);

            PoskoReport::create([
                'uuid' => (string) Str::uuid(),
                'posko_id' => $posko->id,
                'reported_by' => $petugas->id,
                ...$data,
                'note' => $step === 0 ? 'Laporan rutin petugas' : null,
                'recorded_at' => $this->now->subHours($hours),
                'synced_at' => $this->now->subHours($hours)->addMinutes(5),
            ]);
        }
    }

    /**
     * Stok: satu "masuk" besar lalu satu "keluar" (pemakaian) agar riwayat realistis.
     *
     * @param  array<string, int>  $counts
     */
    private function seedStock(Posko $posko, User $petugas, array $counts, string $scenario): void
    {
        $config = self::SCENARIO_STOCK[$scenario];

        foreach ($this->items as $code => $item) {
            $people = (new RefugeeCounts(...$counts))->populationFor($item->basis);

            $target = $item->consumption === ItemConsumption::Harian
                ? $people * $item->rate * ($config['override'][$code] ?? $config['harian'])
                : $people * $item->rate * ($config['override'][$code] ?? $config['sekali']);

            $target = $this->roundStock($target, $item->unit);

            if ($target <= 0) {
                continue;
            }

            // Sepertiga dari stok awal sudah dipakai → masuk = target × 1,5, keluar = target × 0,5
            $used = $this->roundStock($target * 0.5, $item->unit);

            $this->movement($posko, $petugas, $item, StockMovementType::Masuk, $target + $used, 60, 'Bantuan awal');

            if ($used > 0) {
                $this->movement($posko, $petugas, $item, StockMovementType::Keluar, $used, 12, 'Dibagikan ke pengungsi');
            }
        }
    }

    /**
     * 5 klaim aktif (diklaim/dikirim) + 6 diterima + 1 batal (PRD §16.3).
     * Klaim aktif sengaja pada item non-prioritas-tinggi agar status seed tidak berubah.
     */
    private function seedPledges(): void
    {
        $relawan = User::where('email', 'relawan@rakanposko.test')->firstOrFail();
        $relawan2 = User::where('email', 'relawan2@rakanposko.test')->firstOrFail();

        $byScenario = fn (string $scenario, int $nth = 0): Posko => array_values(array_filter(
            $this->poskos,
            fn (string $key): bool => str_starts_with($key, $scenario.'#'),
            ARRAY_FILTER_USE_KEY,
        ))[$nth];

        // Aktif
        $this->pledge($byScenario('merah_utama'), 'SELIMUT', $relawan, 20, PledgeStatus::Diklaim, 3);
        $this->pledge($byScenario('kuning', 0), 'SELIMUT', $relawan2, 10, PledgeStatus::Diklaim, 5);
        $this->pledge($byScenario('kuning', 1), 'TIKAR', $relawan, 4, PledgeStatus::Dikirim, 8);
        $this->pledge($byScenario('merah', 0), 'SABUN_MANDI', $relawan2, 15, PledgeStatus::Dikirim, 10);
        $this->pledge($byScenario('merah', 1), 'SELIMUT', $relawan, 25, PledgeStatus::Diklaim, 2);

        // Diterima (menambah stok posko hijau)
        $this->pledge($byScenario('hijau', 0), 'BERAS', $relawan, 25, PledgeStatus::Diterima, 50);
        $this->pledge($byScenario('hijau', 1), 'AIR_BERSIH', $relawan2, 500, PledgeStatus::Diterima, 46);
        $this->pledge($byScenario('hijau', 2), 'POPOK', $relawan, 60, PledgeStatus::Diterima, 40);
        $this->pledge($byScenario('hijau', 3), 'MPASI', $relawan2, 30, PledgeStatus::Diterima, 36);
        $this->pledge($byScenario('hijau', 4), 'LAUK_SIAP_SAJI', $relawan, 100, PledgeStatus::Diterima, 30);
        $this->pledge($byScenario('merah_utama'), 'AIR_BERSIH', $relawan2, 400, PledgeStatus::Diterima, 26);

        // Batal
        $this->pledge($byScenario('kuning', 2), 'TERPAL', $relawan, 5, PledgeStatus::Batal, 20);
    }

    private function pledge(Posko $posko, string $itemCode, User $volunteer, float $qty, PledgeStatus $status, int $hoursAgo): void
    {
        $item = $this->items[$itemCode];
        $createdAt = $this->now->subHours($hoursAgo);
        $shippedAt = $createdAt->addHours(2);
        $receivedAt = $createdAt->addHours(6);

        $pledge = Pledge::create([
            'uuid' => (string) Str::uuid(),
            'posko_id' => $posko->id,
            'item_id' => $item->id,
            'volunteer_id' => $volunteer->id,
            'qty' => $qty,
            'status' => $status,
            'eta' => $status->isActive() ? $this->now->addHours(6) : null,
            'note' => null,
            'shipped_at' => in_array($status, [PledgeStatus::Dikirim, PledgeStatus::Diterima], true) ? $shippedAt : null,
            'received_at' => $status === PledgeStatus::Diterima ? $receivedAt : null,
            'received_qty' => $status === PledgeStatus::Diterima ? $qty : null,
            'cancelled_at' => $status === PledgeStatus::Batal ? $shippedAt : null,
            'cancel_reason' => $status === PledgeStatus::Batal ? Pledge::CANCEL_REASON_RELAWAN : null,
        ]);
        $pledge->forceFill(['created_at' => $createdAt, 'updated_at' => $createdAt])->save();

        // Riwayat status
        $history = match ($status) {
            PledgeStatus::Diklaim => [[null, PledgeStatus::Diklaim, $createdAt]],
            PledgeStatus::Dikirim => [[null, PledgeStatus::Diklaim, $createdAt], [PledgeStatus::Diklaim, PledgeStatus::Dikirim, $shippedAt]],
            PledgeStatus::Diterima => [
                [null, PledgeStatus::Diklaim, $createdAt],
                [PledgeStatus::Diklaim, PledgeStatus::Dikirim, $shippedAt],
                [PledgeStatus::Dikirim, PledgeStatus::Diterima, $receivedAt],
            ],
            PledgeStatus::Batal => [[null, PledgeStatus::Diklaim, $createdAt], [PledgeStatus::Diklaim, PledgeStatus::Batal, $shippedAt]],
        };

        foreach ($history as [$from, $to, $at]) {
            $actor = $to === PledgeStatus::Diterima ? $posko->petugas_id : $volunteer->id;
            $event = PledgeEvent::create(['pledge_id' => $pledge->id, 'from_status' => $from, 'to_status' => $to, 'user_id' => $actor]);
            $event->forceFill(['created_at' => $at])->save();
        }

        // Bantuan diterima menambah stok posko
        if ($status === PledgeStatus::Diterima) {
            StockMovement::create([
                'uuid' => (string) Str::uuid(),
                'posko_id' => $posko->id,
                'item_id' => $item->id,
                'type' => StockMovementType::Masuk,
                'qty' => $qty,
                'pledge_id' => $pledge->id,
                'recorded_by' => (int) $posko->petugas_id,
                'note' => 'Bantuan relawan diterima',
                'recorded_at' => $receivedAt,
                'synced_at' => $receivedAt,
            ]);
        }
    }

    private function movement(Posko $posko, User $petugas, Item $item, StockMovementType $type, float $qty, int $hoursAgo, string $note): void
    {
        StockMovement::create([
            'uuid' => (string) Str::uuid(),
            'posko_id' => $posko->id,
            'item_id' => $item->id,
            'type' => $type,
            'qty' => $qty,
            'recorded_by' => $petugas->id,
            'note' => $note,
            'recorded_at' => $this->now->subHours($hoursAgo),
            'synced_at' => $this->now->subHours($hoursAgo),
        ]);
    }

    /** Stok barang tak terpecah dibulatkan ke bawah; lainnya 1 desimal. */
    private function roundStock(float $qty, string $unit): float
    {
        return in_array($unit, NeedCalculator::WHOLE_UNITS, true)
            ? floor($qty)
            : round($qty, 1);
    }
}
