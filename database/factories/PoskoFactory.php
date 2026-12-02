<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Enums\PoskoStatus;
use App\Models\Posko;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Posko>
 */
final class PoskoFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => 'Posko '.fake()->unique()->streetName(),
            'kabupaten' => 'Kota Lhokseumawe',
            'kecamatan' => fake()->randomElement(['Banda Sakti', 'Muara Dua', 'Muara Satu', 'Blang Mangat']),
            'gampong' => 'Gampong Contoh '.fake()->numberBetween(1, 99),
            'address_note' => null,
            'lat' => fake()->randomFloat(7, 5.10, 5.22),
            'lng' => fake()->randomFloat(7, 97.05, 97.20),
            'petugas_id' => User::factory()->petugas(),
            'verified_at' => now(),
            'rejected_at' => null,
            'status' => PoskoStatus::TidakMelapor,
        ];
    }

    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'verified_at' => null,
            'status' => PoskoStatus::BelumTerverifikasi,
        ]);
    }

    public function rejected(): static
    {
        return $this->state(fn (array $attributes) => [
            'verified_at' => null,
            'rejected_at' => now(),
            'status' => PoskoStatus::BelumTerverifikasi,
        ]);
    }
}
