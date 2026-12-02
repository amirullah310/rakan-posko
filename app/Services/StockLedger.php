<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\StockMovementType;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\StockMovement;

/**
 * Membaca stok dan bantuan dalam perjalanan dari data append-only.
 * Stok tidak pernah disimpan sebagai angka yang di-update; selalu dijumlahkan
 * dari pergerakan, sehingga urutan sinkronisasi tidak memengaruhi hasil.
 */
final class StockLedger
{
    /**
     * Stok per item = Σ masuk − Σ keluar + Σ koreksi (PRD §10.5).
     *
     * @return array<int, float> item_id => stok
     */
    public function available(Posko $posko): array
    {
        return StockMovement::query()
            ->where('posko_id', $posko->id)
            ->groupBy('item_id')
            ->selectRaw('item_id, SUM(CASE WHEN type = ? THEN -qty ELSE qty END) AS stock', [StockMovementType::Keluar->value])
            ->pluck('stock', 'item_id')
            ->map(fn ($value): float => (float) $value)
            ->all();
    }

    /**
     * Total klaim yang masih berjalan (diklaim/dikirim) per item.
     *
     * @return array<int, float> item_id => qty
     */
    public function inTransit(Posko $posko): array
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
