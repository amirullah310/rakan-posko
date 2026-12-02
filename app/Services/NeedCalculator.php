<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\ItemConsumption;
use App\Enums\ItemPriority;
use App\Enums\PoskoStatus;
use App\Services\Needs\ItemData;
use App\Services\Needs\ItemNeed;
use App\Services\Needs\PoskoNeedsResult;
use App\Services\Needs\RefugeeCounts;
use Carbon\CarbonImmutable;

/**
 * SATU-SATUNYA tempat menghitung kebutuhan posko (PRD §11).
 *
 * Kelas murni: tidak menyentuh database dan tidak memanggil now().
 * Semua data (termasuk waktu sekarang) dioper sebagai parameter,
 * sehingga mudah diuji dan hasilnya selalu sama untuk input yang sama.
 */
final class NeedCalculator
{
    /** Kebutuhan item harian dihitung untuk 3 hari ke depan. */
    public const HORIZON_DAYS = 3;

    /** Cakupan < 1 hari pada item prioritas tinggi → merah. */
    public const RED_DAYS = 1.0;

    /** Cakupan < 3 hari pada item prioritas tinggi → kuning. */
    public const YELLOW_DAYS = 3.0;

    /** Laporan lebih tua dari ini → tidak_melapor. */
    public const STALE_HOURS = 24;

    /** Satuan yang tidak bisa dipecah: dibulatkan ke atas ke bilangan bulat. */
    public const WHOLE_UNITS = ['pcs', 'bungkus', 'lembar', 'batang', 'kaleng', 'paket', 'pack'];

    /**
     * @param  RefugeeCounts|null  $counts  laporan terbaru (null jika belum pernah lapor)
     * @param  list<ItemData>  $items  katalog
     * @param  array<int, float>  $available  item_id => stok tersedia
     * @param  array<int, float>  $inTransit  item_id => qty klaim berstatus diklaim|dikirim
     */
    public function calculate(
        ?RefugeeCounts $counts,
        array $items,
        array $available,
        array $inTransit,
        ?CarbonImmutable $lastReportAt,
        CarbonImmutable $now,
        bool $verified,
    ): PoskoNeedsResult {
        $counts ??= new RefugeeCounts;

        $needs = [];
        foreach ($items as $item) {
            $needs[] = $this->calculateItem(
                $item,
                $counts,
                max(0.0, (float) ($available[$item->id] ?? 0)),
                max(0.0, (float) ($inTransit[$item->id] ?? 0)),
            );
        }

        [$status, $reason] = $this->determineStatus($counts, $items, $needs, $lastReportAt, $now, $verified);

        return new PoskoNeedsResult(
            needs: $needs,
            status: $status,
            reason: $reason,
            score: $this->score($items, $needs),
            totalRefugees: $counts->total(),
        );
    }

    /**
     * Rumus PRD §11.3.
     */
    private function calculateItem(ItemData $item, RefugeeCounts $counts, float $available, float $inTransit): ItemNeed
    {
        $people = $counts->populationFor($item->basis);

        if ($item->consumption === ItemConsumption::Harian) {
            $daily = $people * $item->rate;
            $required = $daily * self::HORIZON_DAYS;
        } else {
            $daily = null;
            $required = $people * $item->rate;
        }

        $required = $this->roundQty($required, $item->unit);
        $shortage = $this->roundQty(max(0.0, $required - $available - $inTransit), $item->unit);
        $coverage = $daily !== null && $daily > 0
            ? round(($available + $inTransit) / $daily, 2)
            : null;

        return new ItemNeed(
            itemId: $item->id,
            required: $required,
            available: $available,
            inTransit: $inTransit,
            shortage: $shortage,
            coverageDays: $coverage,
        );
    }

    /**
     * Status posko, dievaluasi berurutan (PRD §11.4).
     *
     * @param  list<ItemData>  $items
     * @param  list<ItemNeed>  $needs
     * @return array{PoskoStatus, string}
     */
    private function determineStatus(
        RefugeeCounts $counts,
        array $items,
        array $needs,
        ?CarbonImmutable $lastReportAt,
        CarbonImmutable $now,
        bool $verified,
    ): array {
        // 1. Belum diverifikasi koordinator: tidak tampil publik.
        if (! $verified) {
            return [PoskoStatus::BelumTerverifikasi, 'Menunggu verifikasi koordinator'];
        }

        // 2. Belum pernah lapor, atau laporan terakhir > 24 jam.
        if ($lastReportAt === null) {
            return [PoskoStatus::TidakMelapor, 'Belum pernah melapor'];
        }

        $hoursSinceReport = (int) floor($lastReportAt->diffInMinutes($now) / 60);
        if ($lastReportAt->diffInSeconds($now) > self::STALE_HOURS * 3600) {
            return [PoskoStatus::TidakMelapor, "Tidak ada laporan sejak {$hoursSinceReport} jam"];
        }

        // 3. Tidak ada pengungsi.
        if ($counts->total() === 0) {
            return [PoskoStatus::Hijau, 'Tidak ada pengungsi'];
        }

        // Pasangkan item prioritas tinggi dengan hasil hitungnya.
        $critical = [];
        foreach ($items as $index => $item) {
            if ($item->priority === ItemPriority::Tinggi) {
                $critical[] = [$item, $needs[$index]];
            }
        }

        // 4. Merah: item tinggi harian dengan cakupan < 1 hari.
        $lowest = $this->lowestCoverage($critical, self::RED_DAYS);
        if ($lowest !== null) {
            return [PoskoStatus::Merah, $this->coverageReason($lowest[0], $lowest[1])];
        }

        // 5. Kuning: item tinggi harian < 3 hari, atau item tinggi sekali masih kurang.
        $lowest = $this->lowestCoverage($critical, self::YELLOW_DAYS);
        if ($lowest !== null) {
            return [PoskoStatus::Kuning, $this->coverageReason($lowest[0], $lowest[1])];
        }

        foreach ($critical as [$item, $need]) {
            if ($item->consumption === ItemConsumption::Sekali && $need->shortage > 0) {
                return [PoskoStatus::Kuning, "{$item->name} kurang {$this->formatNumber($need->shortage)} {$item->unit}"];
            }
        }

        // 6. Selain itu hijau.
        return [PoskoStatus::Hijau, 'Kebutuhan utama tercukupi 3 hari'];
    }

    /**
     * Item harian dengan cakupan terendah yang berada di bawah batas.
     *
     * @param  list<array{ItemData, ItemNeed}>  $pairs
     * @return array{ItemData, ItemNeed}|null
     */
    private function lowestCoverage(array $pairs, float $belowDays): ?array
    {
        $lowest = null;

        foreach ($pairs as $pair) {
            [$item, $need] = $pair;

            if ($item->consumption !== ItemConsumption::Harian || $need->coverageDays === null) {
                continue;
            }

            if ($need->coverageDays < $belowDays
                && ($lowest === null || $need->coverageDays < $lowest[1]->coverageDays)) {
                $lowest = $pair;
            }
        }

        return $lowest;
    }

    private function coverageReason(ItemData $item, ItemNeed $need): string
    {
        return "{$item->name} cukup {$this->formatNumber((float) $need->coverageDays)} hari";
    }

    /**
     * Skor urutan daftar (PRD §11.5): persentase kekurangan × bobot prioritas.
     *
     * @param  list<ItemData>  $items
     * @param  list<ItemNeed>  $needs
     */
    private function score(array $items, array $needs): int
    {
        $score = 0;

        foreach ($items as $index => $item) {
            $need = $needs[$index];

            if ($need->required <= 0) {
                continue;
            }

            $percent = min(100, (int) round($need->shortage / $need->required * 100));
            $score += $percent * $item->priority->weight();
        }

        return $score;
    }

    /**
     * Satuan tak terpecah dibulatkan ke atas; liter/kg/gram ke 1 desimal (PRD §11.3).
     */
    private function roundQty(float $qty, string $unit): float
    {
        if (in_array($unit, self::WHOLE_UNITS, true)) {
            // round(…, 6) dulu agar 2,0000000000000004 tidak menjadi 3
            return (float) ceil(round($qty, 6));
        }

        return round($qty, 1);
    }

    /** 0.67 → "0,7"; 2.0 → "2" */
    private function formatNumber(float $value): string
    {
        $formatted = number_format($value, 1, ',', '.');

        return str_ends_with($formatted, ',0') ? substr($formatted, 0, -2) : $formatted;
    }
}
