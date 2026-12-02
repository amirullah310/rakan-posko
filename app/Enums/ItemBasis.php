<?php

declare(strict_types=1);

namespace App\Enums;

/**
 * Kelompok populasi yang menjadi dasar perhitungan kebutuhan sebuah item (PRD §11.2).
 */
enum ItemBasis: string
{
    case Semua = 'semua';
    case NonBayi = 'non_bayi';
    case Balita = 'balita';
    case BayiBalita = 'bayi_balita';
    case IbuHamil = 'ibu_hamil';
    case Lansia = 'lansia';
}
