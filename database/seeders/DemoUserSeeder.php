<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use App\Support\DemoAccounts;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Akun demo (PRD §16.1). Password diambil dari DEMO_PASSWORD di .env.
 */
final class DemoUserSeeder extends Seeder
{
    /**
     * Petugas tambahan untuk posko seed lain: 11 posko terverifikasi + 2 posko
     * belum terverifikasi (PRD §16.1 menyebut 11; lihat DECISIONS).
     */
    public const EXTRA_PETUGAS = 13;

    public function run(): void
    {
        $password = Hash::make((string) config('app.demo_password'));

        foreach (DemoAccounts::all() as $account) {
            $this->upsert($account['email'], $account['name'], $account['role'], $account['phone'], $password);
        }

        for ($n = 1; $n <= self::EXTRA_PETUGAS; $n++) {
            $this->upsert(
                "petugas{$n}@rakanposko.test",
                "Petugas Posko {$n}",
                UserRole::Petugas,
                sprintf('0812%08d', 100 + $n),
                $password,
            );
        }
    }

    private function upsert(string $email, string $name, UserRole $role, string $phone, string $password): void
    {
        User::updateOrCreate(['email' => $email], [
            'name' => $name,
            'role' => $role,
            'phone' => $phone,
            'password' => $password,
            'email_verified_at' => now(),
        ]);
    }
}
