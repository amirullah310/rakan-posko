<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PoskoStatus;
use App\Models\Posko;
use App\Models\PoskoNeed;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/**
 * Daftar kebutuhan lintas posko untuk relawan (PRD F4.1).
 * Satu baris = posko × barang dengan kekurangan > 0, hanya posko terverifikasi.
 * Urutan: status posko (merah dulu) → prioritas barang → kekurangan terbesar.
 * Membaca cache posko_needs, tanpa menghitung ulang.
 */
final class NeedsQuery
{
    /** Batas baris agar halaman tetap ringan (12 barang × banyak posko). */
    public const LIMIT = 200;

    /**
     * @return Collection<int, PoskoNeed>
     */
    public function rows(?string $kabupaten = null, ?int $itemId = null, ?int $poskoId = null): Collection
    {
        return PoskoNeed::query()
            ->select('posko_needs.*')
            ->join('poskos', 'poskos.id', '=', 'posko_needs.posko_id')
            ->join('items', 'items.id', '=', 'posko_needs.item_id')
            ->where('posko_needs.shortage_qty', '>', 0)
            // sama dengan scope Posko::verified(), ditulis langsung karena tabel sudah di-join
            ->whereNotNull('poskos.verified_at')
            ->whereNull('poskos.rejected_at')
            ->when($kabupaten, fn (Builder $q, string $value) => $q->where('poskos.kabupaten', $value))
            ->when($itemId, fn (Builder $q, int $value) => $q->where('posko_needs.item_id', $value))
            ->when($poskoId, fn (Builder $q, int $value) => $q->where('posko_needs.posko_id', $value))
            ->orderByRaw(
                'CASE poskos.status WHEN ? THEN ? WHEN ? THEN ? WHEN ? THEN ? WHEN ? THEN ? WHEN ? THEN ? ELSE 99 END',
                $this->statusOrderBindings(),
            )
            ->orderByRaw("CASE items.priority WHEN 'tinggi' THEN 0 WHEN 'sedang' THEN 1 ELSE 2 END")
            ->orderByDesc('posko_needs.shortage_qty')
            ->orderBy('poskos.name')
            ->limit(self::LIMIT)
            ->with(['posko', 'item'])
            ->get();
    }

    /**
     * Daftar kabupaten yang punya posko terverifikasi (untuk filter).
     *
     * @return list<string>
     */
    public function kabupatens(): array
    {
        /** @var list<string> $values */
        $values = Posko::query()->verified()->distinct()->orderBy('kabupaten')->pluck('kabupaten')->all();

        return $values;
    }

    /**
     * Pasangan [status, urutan] untuk CASE di atas, dari PoskoStatus::sortOrder()
     * (merah → tidak_melapor → kuning → hijau). Nilai dikirim sebagai binding,
     * bukan disambung ke SQL. Jumlah "WHEN ? THEN ?" = jumlah case enum (5).
     *
     * @return list<string|int>
     */
    private function statusOrderBindings(): array
    {
        $bindings = [];

        foreach (PoskoStatus::cases() as $status) {
            $bindings[] = $status->value;
            $bindings[] = $status->sortOrder();
        }

        return $bindings;
    }
}
