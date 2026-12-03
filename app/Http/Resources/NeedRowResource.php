<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\PoskoNeed;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Satu baris di /kebutuhan: posko × barang yang masih kurang (PRD F4.1).
 *
 * @mixin PoskoNeed
 */
final class NeedRowResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'shortage_qty' => $this->shortage_qty,
            'required_qty' => $this->required_qty,
            'in_transit_qty' => $this->in_transit_qty,
            'coverage_days' => $this->coverage_days,
            'posko' => [
                'id' => $this->posko->id,
                'name' => $this->posko->name,
                'kecamatan' => $this->posko->kecamatan,
                'kabupaten' => $this->posko->kabupaten,
                'status' => $this->posko->status->value,
            ],
            'item' => [
                'id' => $this->item->id,
                'code' => $this->item->code,
                'name' => $this->item->name,
                'unit' => $this->item->unit,
                'priority' => $this->item->priority->value,
            ],
        ];
    }
}
