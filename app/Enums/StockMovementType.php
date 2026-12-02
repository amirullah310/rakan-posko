<?php

declare(strict_types=1);

namespace App\Enums;

enum StockMovementType: string
{
    case Masuk = 'masuk';
    case Keluar = 'keluar';
    case Koreksi = 'koreksi';

    public function label(): string
    {
        return match ($this) {
            self::Masuk => 'Masuk',
            self::Keluar => 'Keluar',
            self::Koreksi => 'Koreksi',
        };
    }

    /**
     * Pengaruh qty terhadap stok: masuk menambah, keluar mengurangi,
     * koreksi memakai tanda qty apa adanya (PRD §10.5).
     */
    public function signedQty(float $qty): float
    {
        return match ($this) {
            self::Masuk => abs($qty),
            self::Keluar => -abs($qty),
            self::Koreksi => $qty,
        };
    }
}
