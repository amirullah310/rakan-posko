<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Status posko hasil NeedCalculator (PRD §11.4).
 */
enum PoskoStatus: string
{
    case BelumTerverifikasi = 'belum_terverifikasi';
    case TidakMelapor = 'tidak_melapor';
    case Merah = 'merah';
    case Kuning = 'kuning';
    case Hijau = 'hijau';

    public function label(): string
    {
        return match ($this) {
            self::BelumTerverifikasi => 'Belum terverifikasi',
            self::TidakMelapor => 'Tidak melapor',
            self::Merah => 'Kritis',
            self::Kuning => 'Waspada',
            self::Hijau => 'Cukup',
        };
    }

    /**
     * Urutan tampil di daftar: merah → tidak_melapor → kuning → hijau (PRD F3.1 AC3).
     */
    public function sortOrder(): int
    {
        return match ($this) {
            self::Merah => 0,
            self::TidakMelapor => 1,
            self::Kuning => 2,
            self::Hijau => 3,
            self::BelumTerverifikasi => 4,
        };
    }
}
