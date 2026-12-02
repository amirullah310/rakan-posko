<?php

declare(strict_types=1);

namespace App\Services;

use App\Http\Resources\IncomingPledgeResource;
use App\Http\Resources\ItemResource;
use App\Http\Resources\PoskoReportResource;
use App\Http\Resources\PoskoSummaryResource;
use App\Models\Item;
use App\Models\User;

/**
 * Data awal yang disalin PWA ke IndexedDB agar bisa bekerja offline (PRD §13.3):
 * posko, katalog, stok server, laporan terakhir, dan bantuan yang sedang menuju posko.
 */
final class PoskoAppBootstrap
{
    public function __construct(private readonly StockLedger $ledger) {}

    /**
     * @return array<string, mixed>
     */
    public function for(User $user): array
    {
        $posko = $user->posko;
        $items = Item::query()->orderBy('sort_order')->orderBy('id')->get();

        $stock = [];
        $latestReport = null;
        $incoming = [];

        if ($posko !== null) {
            $available = $this->ledger->available($posko);

            foreach ($items as $item) {
                $stock[] = [
                    'item_id' => $item->id,
                    'available_qty' => max(0.0, $available[$item->id] ?? 0.0),
                ];
            }

            $latestReport = $posko->latestReport;
            $incoming = $posko->pledges()
                ->active()
                ->with('volunteer')
                ->orderBy('created_at')
                ->get();
        }

        return [
            'server_time' => now()->toIso8601ZuluString(),
            'posko' => $posko === null ? null : new PoskoSummaryResource($posko),
            'items' => ItemResource::collection($items),
            'stock' => $stock,
            'latest_report' => $latestReport === null ? null : new PoskoReportResource($latestReport),
            'incoming_pledges' => IncomingPledgeResource::collection($incoming),
        ];
    }
}
