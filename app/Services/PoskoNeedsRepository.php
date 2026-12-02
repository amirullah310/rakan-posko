<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\StockMovementType;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoNeed;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Services\Needs\ItemData;
use App\Services\Needs\PoskoNeedsResult;
use App\Services\Needs\RefugeeCounts;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/**
 * Jembatan antara database dan NeedCalculator:
 * ambil data posko → hitung (NeedCalculator) → simpan cache posko_needs + kolom status poskos.
 */
final class PoskoNeedsRepository
{
    public function __construct(private readonly NeedCalculator $calculator) {}

    public function recalculate(Posko $posko, ?CarbonImmutable $now = null): PoskoNeedsResult
    {
        $now ??= CarbonImmutable::now();

        $items = Item::query()->orderBy('sort_order')->orderBy('id')->get();
        $latest = $this->latestReport($posko);

        $result = $this->calculator->calculate(
            counts: $latest === null ? null : $this->countsFrom($latest),
            items: array_values($items->map(fn (Item $item): ItemData => ItemData::fromModel($item))->all()),
            available: $this->availableStock($posko),
            inTransit: $this->inTransit($posko),
            lastReportAt: $latest?->recorded_at?->toImmutable(),
            now: $now,
            verified: $posko->isVerified(),
        );

        DB::transaction(function () use ($posko, $result, $latest, $now): void {
            $rows = array_map(fn ($need): array => [
                'posko_id' => $posko->id,
                'item_id' => $need->itemId,
                'required_qty' => $need->required,
                'available_qty' => $need->available,
                'in_transit_qty' => $need->inTransit,
                'shortage_qty' => $need->shortage,
                'coverage_days' => $need->coverageDays,
                'updated_at' => $now,
            ], $result->needs);

            PoskoNeed::query()->upsert(
                $rows,
                ['posko_id', 'item_id'],
                ['required_qty', 'available_qty', 'in_transit_qty', 'shortage_qty', 'coverage_days', 'updated_at'],
            );

            $posko->forceFill([
                'status' => $result->status,
                'status_reason' => $result->reason,
                'needs_score' => $result->score,
                'total_refugees' => $result->totalRefugees,
                'last_report_at' => $latest?->recorded_at,
                'needs_updated_at' => $now,
            ])->save();
        });

        return $result;
    }

    /**
     * Laporan "terkini" = recorded_at terbesar (bukan yang terakhir tiba di server).
     */
    private function latestReport(Posko $posko): ?PoskoReport
    {
        return $posko->reports()
            ->orderByDesc('recorded_at')
            ->orderByDesc('id')
            ->first();
    }

    private function countsFrom(PoskoReport $report): RefugeeCounts
    {
        return new RefugeeCounts(
            dewasa: $report->dewasa,
            anak: $report->anak,
            balita: $report->balita,
            bayi: $report->bayi,
            ibu_hamil: $report->ibu_hamil,
            lansia: $report->lansia,
            disabilitas: $report->disabilitas,
        );
    }

    /**
     * Stok per item = Σ masuk − Σ keluar + Σ koreksi (PRD §10.5).
     *
     * @return array<int, float>
     */
    private function availableStock(Posko $posko): array
    {
        $keluar = StockMovementType::Keluar->value;

        return StockMovement::query()
            ->where('posko_id', $posko->id)
            ->groupBy('item_id')
            ->selectRaw('item_id, SUM(CASE WHEN type = ? THEN -qty ELSE qty END) AS stock', [$keluar])
            ->pluck('stock', 'item_id')
            ->map(fn ($value): float => (float) $value)
            ->all();
    }

    /**
     * Total klaim yang masih berjalan (diklaim/dikirim) per item.
     *
     * @return array<int, float>
     */
    private function inTransit(Posko $posko): array
    {
        return Pledge::query()
            ->where('posko_id', $posko->id)
            ->active()
            ->groupBy('item_id')
            ->selectRaw('item_id, SUM(qty) AS qty')
            ->pluck('qty', 'item_id')
            ->map(fn ($value): float => (float) $value)
            ->all();
    }
}
