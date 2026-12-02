<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PoskoStatus;
use App\Models\Posko;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * Data peta publik: posko terverifikasi + kekurangan terbesar, terurut
 * merah → tidak_melapor → kuning → hijau lalu needs_score menurun (PRD F3.1 AC3).
 * Hanya membaca cache (posko_needs & kolom status), tanpa menghitung ulang (NF1).
 */
final class MapQuery
{
    /** Jumlah kekurangan teratas per posko yang ditampilkan di peta. */
    public const TOP_SHORTAGES = 3;

    /**
     * @return Collection<int, Posko>
     */
    public function poskos(?string $kabupaten = null, ?PoskoStatus $status = null): Collection
    {
        $poskos = Posko::query()
            ->verified()
            ->when($kabupaten, fn (Builder $q, string $value) => $q->where('kabupaten', $value))
            ->when($status, fn (Builder $q, PoskoStatus $value) => $q->where('status', $value->value))
            ->with(['needs' => function (HasMany $query): void {
                $query->where('shortage_qty', '>', 0)
                    ->join('items', 'items.id', '=', 'posko_needs.item_id')
                    // prioritas tinggi dulu, lalu kekurangan terbesar
                    ->orderByRaw("CASE items.priority WHEN 'tinggi' THEN 0 WHEN 'sedang' THEN 1 ELSE 2 END")
                    ->orderByDesc('posko_needs.shortage_qty')
                    ->select('posko_needs.*')
                    // hanya 3 teratas per posko (batas per induk, window function)
                    // agar tidak menghidrasi ribuan baris yang tidak ditampilkan
                    ->limit(self::TOP_SHORTAGES)
                    ->with('item');
            }])
            ->get();

        return $poskos
            ->sortBy([
                fn (Posko $a, Posko $b): int => $a->status->sortOrder() <=> $b->status->sortOrder(),
                fn (Posko $a, Posko $b): int => $b->needs_score <=> $a->needs_score,
                fn (Posko $a, Posko $b): int => $a->name <=> $b->name,
            ])
            ->values();
    }

    /**
     * Ringkasan di atas peta (PRD F3.1 AC4).
     *
     * @param  Collection<int, Posko>  $poskos
     * @return array{poskos: int, refugees: int, red: int, stale: int}
     */
    public function summary(Collection $poskos): array
    {
        return [
            'poskos' => $poskos->count(),
            'refugees' => (int) $poskos->sum('total_refugees'),
            'red' => $poskos->filter(fn (Posko $p): bool => $p->status === PoskoStatus::Merah)->count(),
            'stale' => $poskos->filter(fn (Posko $p): bool => $p->status === PoskoStatus::TidakMelapor)->count(),
        ];
    }
}
