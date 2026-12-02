<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\StockMovementType;
use App\Models\Item;
use App\Models\Posko;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<StockMovement>
 */
final class StockMovementFactory extends Factory
{
    public function definition(): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'posko_id' => Posko::factory(),
            'item_id' => Item::factory(),
            'type' => StockMovementType::Masuk,
            'qty' => fake()->numberBetween(10, 200),
            'pledge_id' => null,
            'recorded_by' => User::factory()->petugas(),
            'note' => null,
            'recorded_at' => now(),
            'synced_at' => now(),
        ];
    }

    public function keluar(): static
    {
        return $this->state(fn (array $attributes) => ['type' => StockMovementType::Keluar]);
    }
}
