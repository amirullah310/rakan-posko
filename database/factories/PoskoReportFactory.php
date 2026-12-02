<?php

declare(strict_types=1);

namespace Database\Factories;

use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<PoskoReport>
 */
final class PoskoReportFactory extends Factory
{
    public function definition(): array
    {
        return [
            'uuid' => (string) Str::uuid(),
            'posko_id' => Posko::factory(),
            'reported_by' => User::factory()->petugas(),
            'dewasa' => fake()->numberBetween(20, 80),
            'anak' => fake()->numberBetween(5, 30),
            'balita' => fake()->numberBetween(0, 10),
            'bayi' => fake()->numberBetween(0, 5),
            'ibu_hamil' => fake()->numberBetween(0, 4),
            'lansia' => fake()->numberBetween(0, 10),
            'disabilitas' => 0,
            'note' => null,
            'recorded_at' => now(),
            'synced_at' => now(),
        ];
    }
}
