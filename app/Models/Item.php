<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\ItemBasis;
use App\Enums\ItemConsumption;
use App\Enums\ItemPriority;
use Database\Factories\ItemFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * Katalog barang bantuan (PRD §10.3, §11.6).
 *
 * @property int $id
 * @property string $code
 * @property string $name
 * @property string $unit
 * @property ItemBasis $basis
 * @property ItemConsumption $consumption
 * @property float $rate
 * @property ItemPriority $priority
 * @property string|null $source_note
 * @property int $sort_order
 */
#[Fillable(['code', 'name', 'unit', 'basis', 'consumption', 'rate', 'priority', 'source_note', 'sort_order'])]
final class Item extends Model
{
    /** @use HasFactory<ItemFactory> */
    use HasFactory;

    protected function casts(): array
    {
        return [
            'basis' => ItemBasis::class,
            'consumption' => ItemConsumption::class,
            'priority' => ItemPriority::class,
            'rate' => 'float',
            'sort_order' => 'integer',
        ];
    }
}
