<?php

declare(strict_types=1);

namespace App\Services\Needs;

/**
 * Hasil hitung kebutuhan satu item di satu posko.
 */
final readonly class ItemNeed
{
    public function __construct(
        public int $itemId,
        /** Kebutuhan untuk 3 hari (harian) atau total (sekali). */
        public float $required,
        /** Stok tersedia di posko. */
        public float $available,
        /** Klaim relawan yang sedang diklaim/dikirim. */
        public float $inTransit,
        /** max(0, required − available − inTransit) */
        public float $shortage,
        /** (available + inTransit) / kebutuhan harian; null untuk item "sekali". */
        public ?float $coverageDays,
    ) {}
}
