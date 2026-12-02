<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\PledgeStatus;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Pledge>
 */
final class PledgeFactory extends Factory
{
    public function definition(): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'posko_id' => Posko::factory(),
            'item_id' => Item::factory(),
            'volunteer_id' => User::factory(),
            'qty' => fake()->numberBetween(5, 50),
            'status' => PledgeStatus::Diklaim,
            'eta' => null,
            'note' => null,
        ];
    }

    public function dikirim(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => PledgeStatus::Dikirim,
            'shipped_at' => now(),
        ]);
    }

    public function diterima(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => PledgeStatus::Diterima,
            'shipped_at' => now(),
            'received_at' => now(),
            'received_qty' => $attributes['qty'] ?? 10,
        ]);
    }

    public function batal(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => PledgeStatus::Batal,
            'cancelled_at' => now(),
            'cancel_reason' => Pledge::CANCEL_REASON_RELAWAN,
        ]);
    }
}
