<?php

declare(strict_types=1);

namespace App\Services\Needs;

use App\Enums\ItemBasis;
use App\Enums\ItemConsumption;
use App\Enums\ItemPriority;
use App\Models\Item;

/**
 * Data katalog yang dibutuhkan NeedCalculator (tanpa ketergantungan ke Eloquent).
 */
final readonly class ItemData
{
    public function __construct(
        public int $id,
        public string $name,
        public string $unit,
        public ItemBasis $basis,
        public ItemConsumption $consumption,
        public float $rate,
        public ItemPriority $priority,
    ) {}

    public static function fromModel(Item $item): self
    {
        return new self(
            id: $item->id,
            name: $item->name,
            unit: $item->unit,
            basis: $item->basis,
            consumption: $item->consumption,
            rate: $item->rate,
            priority: $item->priority,
        );
    }
}
