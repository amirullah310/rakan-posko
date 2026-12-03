<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Posko;
use App\Models\PoskoNeed;
use App\Services\MapQuery;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Posko untuk peta publik (PRD §13.6).
 *
 * @mixin Posko
 */
final class MapPoskoResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'kabupaten' => $this->kabupaten,
            'kecamatan' => $this->kecamatan,
            'gampong' => $this->gampong,
            'lat' => $this->lat,
            'lng' => $this->lng,
            'status' => $this->status->value,
            'status_reason' => $this->status_reason,
            'total_refugees' => $this->total_refugees,
            'last_report_at' => $this->last_report_at?->toIso8601ZuluString(),
            'needs_score' => $this->needs_score,
            'top_shortages' => $this->whenLoaded('needs', fn () => $this->needs
                ->take(MapQuery::TOP_SHORTAGES)
                ->map(fn (PoskoNeed $need): array => [
                    'item_code' => $need->item->code,
                    'item_name' => $need->item->name,
                    'unit' => $need->item->unit,
                    'shortage_qty' => $need->shortage_qty,
                ])
                ->values()
                ->all(), []),
        ];
    }
}
