<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\PoskoNeed;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Satu baris tabel kebutuhan posko (hasil cache NeedCalculator).
 *
 * @mixin PoskoNeed
 */
final class PoskoNeedResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'item_id' => $this->item_id,
            'item_code' => $this->item->code,
            'item_name' => $this->item->name,
            'unit' => $this->item->unit,
            'priority' => $this->item->priority->value,
            'consumption' => $this->item->consumption->value,
            'required_qty' => $this->required_qty,
            'available_qty' => $this->available_qty,
            'in_transit_qty' => $this->in_transit_qty,
            'shortage_qty' => $this->shortage_qty,
            'coverage_days' => $this->coverage_days,
        ];
    }
}
