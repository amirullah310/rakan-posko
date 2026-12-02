<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\ItemBasis;
use App\Enums\ItemConsumption;
use App\Enums\ItemPriority;
use App\Models\Item;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Item>
 */
final class ItemFactory extends Factory
{
    public function definition(): array
    {
        return [
            'code' => 'ITEM_'.Str::upper(Str::random(8)),
            'name' => fake()->words(2, true),
            'unit' => 'pcs',
            'basis' => ItemBasis::Semua,
            'consumption' => ItemConsumption::Harian,
            'rate' => 1,
            'priority' => ItemPriority::Sedang,
            'source_note' => 'Data uji',
            'sort_order' => 0,
        ];
    }
}
