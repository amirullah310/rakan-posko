<?php

declare(strict_types=1);

namespace App\Services\Needs;

use App\Enums\ItemBasis;

/**
 * Komposisi pengungsi dari laporan terbaru. Enam kategori saling eksklusif;
 * disabilitas hanya overlay (bukan penjumlah total).
 */
final readonly class RefugeeCounts
{
    public function __construct(
        public int $dewasa = 0,
        public int $anak = 0,
        public int $balita = 0,
        public int $bayi = 0,
        public int $ibu_hamil = 0,
        public int $lansia = 0,
        public int $disabilitas = 0,
    ) {}

    public function total(): int
    {
        return $this->dewasa + $this->anak + $this->balita + $this->bayi + $this->ibu_hamil + $this->lansia;
    }

    /**
     * Jumlah orang yang menjadi dasar hitung sebuah item (PRD §11.2).
     */
    public function populationFor(ItemBasis $basis): int
    {
        return match ($basis) {
            ItemBasis::Semua => $this->total(),
            ItemBasis::NonBayi => $this->total() - $this->bayi,
            ItemBasis::Balita => $this->balita,
            ItemBasis::BayiBalita => $this->bayi + $this->balita,
            ItemBasis::IbuHamil => $this->ibu_hamil,
            ItemBasis::Lansia => $this->lansia,
        };
    }
}
