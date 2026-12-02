<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Kategori pengungsi yang saling eksklusif (PRD F1.3).
 * "disabilitas" bukan kategori di sini karena hanya overlay, bukan penjumlah.
 */
enum RefugeeCategory: string
{
    case Dewasa = 'dewasa';
    case Anak = 'anak';
    case Balita = 'balita';
    case Bayi = 'bayi';
    case IbuHamil = 'ibu_hamil';
    case Lansia = 'lansia';

    public function label(): string
    {
        return match ($this) {
            self::Dewasa => 'Dewasa',
            self::Anak => 'Anak',
            self::Balita => 'Balita',
            self::Bayi => 'Bayi',
            self::IbuHamil => 'Ibu hamil',
            self::Lansia => 'Lansia',
        };
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(fn (self $c): string => $c->value, self::cases());
    }
}
