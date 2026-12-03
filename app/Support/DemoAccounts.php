<?php

declare(strict_types=1);

namespace App\Support;

use App\Enums\UserRole;

/**
 * Akun demo utama (PRD §16.1). Dipakai seeder untuk membuat akun dan, bila
 * DEMO_MODE=true, ditampilkan di halaman masuk agar juri bisa mencoba tiap peran.
 * Semua data akun ini fiktif.
 */
final class DemoAccounts
{
    /**
     * @return list<array{email: string, name: string, role: UserRole, phone: string, label: string, hint: string}>
     */
    public static function all(): array
    {
        return [
            [
                'email' => 'koordinator@rakanposko.test',
                'name' => 'Koordinator Demo',
                'role' => UserRole::Koordinator,
                'phone' => '081200000001',
                'label' => 'Koordinator',
                'hint' => 'Dasbor wilayah & verifikasi posko',
            ],
            [
                'email' => 'posko@rakanposko.test',
                'name' => 'Petugas Posko Demo',
                'role' => UserRole::Petugas,
                'phone' => '081200000002',
                'label' => 'Petugas posko',
                'hint' => 'Aplikasi posko: lapor offline, konfirmasi bantuan',
            ],
            [
                'email' => 'relawan@rakanposko.test',
                'name' => 'Relawan Demo',
                'role' => UserRole::Relawan,
                'phone' => '081200000003',
                'label' => 'Relawan',
                'hint' => 'Klaim & kirim bantuan',
            ],
            [
                'email' => 'relawan2@rakanposko.test',
                'name' => 'Komunitas Relawan Kampus',
                'role' => UserRole::Relawan,
                'phone' => '081200000004',
                'label' => 'Relawan 2',
                'hint' => 'Relawan kedua (punya klaim demo)',
            ],
        ];
    }

    /**
     * Untuk halaman masuk: tanpa data yang tidak perlu ditampilkan.
     *
     * @return list<array{email: string, label: string, hint: string}>
     */
    public static function forLogin(): array
    {
        return array_map(fn (array $a): array => [
            'email' => $a['email'],
            'label' => $a['label'],
            'hint' => $a['hint'],
        ], array_slice(self::all(), 0, 3));
    }
}
