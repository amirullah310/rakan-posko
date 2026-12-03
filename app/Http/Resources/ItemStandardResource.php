<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Enums\ItemConsumption;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Standar kebutuhan per barang untuk halaman Tentang: transparansi angka
 * yang dipakai NeedCalculator, termasuk sumber / tanda ASUMSI.
 *
 * @mixin Item
 */
final class ItemStandardResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'unit' => $this->unit,
            'rate' => $this->rate,
            'basis' => $this->basis->label(),
            'daily' => $this->consumption === ItemConsumption::Harian,
            'priority' => $this->priority->value,
            'source_note' => $this->source_note,
            'is_assumption' => str_starts_with((string) $this->source_note, 'ASUMSI'),
        ];
    }
}
