<?php

declare(strict_types=1);

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Artisan;

final class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            ItemSeeder::class,
            DemoUserSeeder::class,
            DemoPoskoSeeder::class,
        ]);

        // Hitung kebutuhan & status semua posko setelah data masuk (PRD §16.3)
        Artisan::call('posko:recalculate');
    }
}
