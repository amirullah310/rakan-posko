<?php

declare(strict_types=1);

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Cache hasil NeedCalculator per (posko, item) (PRD §10.8).
 *
 * @property int $id
 * @property int $posko_id
 * @property int $item_id
 * @property float $required_qty
 * @property float $available_qty
 * @property float $in_transit_qty
 * @property float $shortage_qty
 * @property float|null $coverage_days
 * @property CarbonImmutable|null $updated_at
 * @property-read Posko $posko
 * @property-read Item $item
 */
#[Fillable([
    'posko_id', 'item_id', 'required_qty', 'available_qty', 'in_transit_qty', 'shortage_qty',
    'coverage_days', 'updated_at',
])]
final class PoskoNeed extends Model
{
    public const CREATED_AT = null;

    protected function casts(): array
    {
        return [
            'required_qty' => 'float',
            'available_qty' => 'float',
            'in_transit_qty' => 'float',
            'shortage_qty' => 'float',
            'coverage_days' => 'float',
        ];
    }

    /**
     * @return BelongsTo<Posko, $this>
     */
    public function posko(): BelongsTo
    {
        return $this->belongsTo(Posko::class);
    }

    /**
     * @return BelongsTo<Item, $this>
     */
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }
}
