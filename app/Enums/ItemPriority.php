<?php

declare(strict_types=1);

namespace App\Enums;

enum ItemPriority: string
{
    case Tinggi = 'tinggi';
    case Sedang = 'sedang';
    case Rendah = 'rendah';

    /**
     * Bobot untuk needs_score (PRD §11.5).
     */
    public function weight(): int
    {
        return match ($this) {
            self::Tinggi => 3,
            self::Sedang => 2,
            self::Rendah => 1,
        };
    }

    public function sortOrder(): int
    {
        return match ($this) {
            self::Tinggi => 0,
            self::Sedang => 1,
            self::Rendah => 2,
        };
    }
}
