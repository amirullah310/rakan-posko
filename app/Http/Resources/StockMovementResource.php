<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\StockMovement;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Riwayat pergerakan stok untuk koordinator (PRD F5.3).
 *
 * @mixin StockMovement
 */
final class StockMovementResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'type' => $this->type->value,
            'qty' => $this->qty,
            'item_code' => $this->item->code,
            'item_name' => $this->item->name,
            'unit' => $this->item->unit,
            'note' => $this->note,
            'from_pledge' => $this->pledge_id !== null,
            'recorded_at' => $this->recorded_at->toIso8601ZuluString(),
        ];
    }
}
