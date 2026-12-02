<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Peran pengguna yang disimpan di DB. Pengunjung tanpa login (guest) tidak disimpan.
 */
enum UserRole: string
{
    case Relawan = 'relawan';
    case Petugas = 'petugas';
    case Koordinator = 'koordinator';

    public function label(): string
    {
        return match ($this) {
            self::Relawan => 'Relawan',
            self::Petugas => 'Petugas Posko',
            self::Koordinator => 'Koordinator',
        };
    }
}
