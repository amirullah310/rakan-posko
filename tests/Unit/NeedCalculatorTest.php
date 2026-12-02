<?php

declare(strict_types=1);

use App\Enums\ItemBasis;
use App\Enums\ItemConsumption;
use App\Enums\ItemPriority;
use App\Enums\PoskoStatus;
use App\Services\NeedCalculator;
use App\Services\Needs\ItemData;
use App\Services\Needs\ItemNeed;
use App\Services\Needs\PoskoNeedsResult;
use App\Services\Needs\RefugeeCounts;
use Carbon\CarbonImmutable;

/*
| Skenario minimal PRD §17.2. NeedCalculator adalah kelas murni: tidak ada DB,
| waktu dioper sebagai parameter, sehingga test ini cepat dan deterministik.
*/

const AIR = 1;
const POPOK = 2;
const SELIMUT = 3;
const BERAS = 4;
const LAUK = 5;

function air(): ItemData
{
    return new ItemData(AIR, 'Air bersih', 'liter', ItemBasis::Semua, ItemConsumption::Harian, 15, ItemPriority::Tinggi);
}

function popok(): ItemData
{
    return new ItemData(POPOK, 'Popok sekali pakai', 'pcs', ItemBasis::BayiBalita, ItemConsumption::Harian, 5, ItemPriority::Tinggi);
}

function selimut(ItemPriority $priority = ItemPriority::Sedang): ItemData
{
    return new ItemData(SELIMUT, 'Selimut', 'lembar', ItemBasis::Semua, ItemConsumption::Sekali, 1, $priority);
}

function beras(): ItemData
{
    return new ItemData(BERAS, 'Beras', 'kg', ItemBasis::NonBayi, ItemConsumption::Harian, 0.4, ItemPriority::Tinggi);
}

function now_(): CarbonImmutable
{
    return CarbonImmutable::parse('2026-12-20 12:00:00', 'UTC');
}

/** 100 dewasa saja (tanpa bayi/balita). */
function hundredAdults(): RefugeeCounts
{
    return new RefugeeCounts(dewasa: 100);
}

/**
 * @param  list<ItemData>  $items
 * @param  array<int, float>  $available
 * @param  array<int, float>  $inTransit
 */
function calc(
    ?RefugeeCounts $counts,
    array $items,
    array $available = [],
    array $inTransit = [],
    ?CarbonImmutable $lastReportAt = null,
    bool $verified = true,
): PoskoNeedsResult {
    return (new NeedCalculator)->calculate(
        $counts,
        $items,
        $available,
        $inTransit,
        $lastReportAt ?? now_()->subHour(),
        now_(),
        $verified,
    );
}

function needFor(PoskoNeedsResult $result, int $itemId): ItemNeed
{
    foreach ($result->needs as $need) {
        if ($need->itemId === $itemId) {
            return $need;
        }
    }

    throw new RuntimeException("Item {$itemId} tidak ada di hasil");
}

// 1
it('marks an unverified posko as belum_terverifikasi', function () {
    $result = calc(hundredAdults(), [air()], verified: false);

    expect($result->status)->toBe(PoskoStatus::BelumTerverifikasi);
});

// 2
it('marks a posko that never reported as tidak_melapor', function () {
    $result = (new NeedCalculator)->calculate(null, [air()], [], [], null, now_(), true);

    expect($result->status)->toBe(PoskoStatus::TidakMelapor)
        ->and($result->reason)->toBe('Belum pernah melapor');
});

// 3
it('marks a report older than 24 hours as tidak_melapor', function () {
    $result = calc(hundredAdults(), [air()], [AIR => 99999], lastReportAt: now_()->subHours(25));

    expect($result->status)->toBe(PoskoStatus::TidakMelapor)
        ->and($result->reason)->toBe('Tidak ada laporan sejak 25 jam');
});

it('still treats a report exactly 24 hours old as fresh', function () {
    $result = calc(hundredAdults(), [air()], [AIR => 99999], lastReportAt: now_()->subHours(24));

    expect($result->status)->not->toBe(PoskoStatus::TidakMelapor);
});

// 4
it('marks a posko with zero refugees as hijau', function () {
    $result = calc(new RefugeeCounts, [air()]);

    expect($result->status)->toBe(PoskoStatus::Hijau)
        ->and($result->reason)->toBe('Tidak ada pengungsi');
});

// 5
it('marks merah when a high-priority daily item covers less than 1 day', function () {
    // 100 orang × 15 L = 1500 L/hari; 1000 L = 0,67 hari
    $result = calc(hundredAdults(), [air()], [AIR => 1000]);

    expect($result->status)->toBe(PoskoStatus::Merah)
        ->and($result->reason)->toBe('Air bersih cukup 0,7 hari')
        ->and(needFor($result, AIR)->coverageDays)->toBe(0.67);
});

// 6
it('marks kuning when a high-priority daily item covers 1 to 3 days', function () {
    $result = calc(hundredAdults(), [air()], [AIR => 3000]);

    expect($result->status)->toBe(PoskoStatus::Kuning)
        ->and($result->reason)->toBe('Air bersih cukup 2 hari');
});

// 7
it('marks hijau when every high-priority item covers at least 3 days', function () {
    $result = calc(hundredAdults(), [air(), beras()], [AIR => 4500, BERAS => 120]);

    expect($result->status)->toBe(PoskoStatus::Hijau)
        ->and($result->reason)->toBe('Kebutuhan utama tercukupi 3 hari');
});

it('marks kuning when a high-priority one-off item is short', function () {
    $result = calc(hundredAdults(), [air(), selimut(ItemPriority::Tinggi)], [AIR => 4500, SELIMUT => 40]);

    expect($result->status)->toBe(PoskoStatus::Kuning)
        ->and($result->reason)->toBe('Selimut kurang 60 lembar');
});

it('ignores medium-priority items when choosing the status', function () {
    $result = calc(hundredAdults(), [air(), selimut()], [AIR => 4500]);

    expect($result->status)->toBe(PoskoStatus::Hijau);
});

// 8
it('counts in-transit pledges toward coverage', function () {
    // tersedia 1000 L (0,67 hari) + dalam perjalanan 3500 L → 3 hari
    $result = calc(hundredAdults(), [air()], [AIR => 1000], [AIR => 3500]);
    $need = needFor($result, AIR);

    expect($result->status)->toBe(PoskoStatus::Hijau)
        ->and($need->coverageDays)->toBe(3.0)
        ->and($need->available)->toBe(1000.0)
        ->and($need->inTransit)->toBe(3500.0)
        ->and($need->shortage)->toBe(0.0);
});

// 9
it('counts only bayi and balita for the bayi_balita basis', function () {
    $counts = new RefugeeCounts(dewasa: 50, anak: 20, balita: 4, bayi: 2, lansia: 5);
    $result = calc($counts, [popok()], [POPOK => 0]);

    // (4 + 2) × 5 pcs × 3 hari
    expect(needFor($result, POPOK)->required)->toBe(90.0);
});

// 10
it('excludes bayi from the non_bayi basis', function () {
    $counts = new RefugeeCounts(dewasa: 10, bayi: 5);
    $result = calc($counts, [beras()]);

    // 10 × 0,4 kg × 3 hari = 12 kg (bayi tidak dihitung)
    expect(needFor($result, BERAS)->required)->toBe(12.0);
});

// 11
it('computes one-off items without the 3-day horizon and without coverage', function () {
    $result = calc(hundredAdults(), [selimut()], [SELIMUT => 30]);
    $need = needFor($result, SELIMUT);

    expect($need->required)->toBe(100.0)
        ->and($need->shortage)->toBe(70.0)
        ->and($need->coverageDays)->toBeNull();
});

// 12
it('rounds whole units up and liters to one decimal', function () {
    $counts = new RefugeeCounts(balita: 1, bayi: 0, dewasa: 1);
    $popok = new ItemData(POPOK, 'Popok', 'pcs', ItemBasis::BayiBalita, ItemConsumption::Harian, 1.1, ItemPriority::Tinggi);
    $air = new ItemData(AIR, 'Air', 'liter', ItemBasis::Semua, ItemConsumption::Harian, 1.234, ItemPriority::Tinggi);

    $result = calc($counts, [$popok, $air]);

    // 1 × 1,1 × 3 = 3,3 pcs → 4 pcs; 2 × 1,234 × 3 = 7,404 L → 7,4 L
    expect(needFor($result, POPOK)->required)->toBe(4.0)
        ->and(needFor($result, AIR)->required)->toBe(7.4);
});

it('does not round up whole units because of floating point noise', function () {
    // 10 × 0,2 = 2,0000000000000004 di floating point → tetap 2, bukan 3
    $tikar = new ItemData(9, 'Tikar', 'lembar', ItemBasis::Semua, ItemConsumption::Sekali, 0.2, ItemPriority::Sedang);
    $result = calc(new RefugeeCounts(dewasa: 10), [$tikar]);

    expect(needFor($result, 9)->required)->toBe(2.0);
});

// 13
it('never returns a negative shortage', function () {
    $result = calc(hundredAdults(), [air(), selimut()], [AIR => 999999, SELIMUT => 500], [SELIMUT => 50]);

    expect(needFor($result, AIR)->shortage)->toBe(0.0)
        ->and(needFor($result, SELIMUT)->shortage)->toBe(0.0);
});

// 14
it('weights needs_score by item priority', function () {
    $lauk = new ItemData(LAUK, 'Lauk', 'bungkus', ItemBasis::NonBayi, ItemConsumption::Harian, 2, ItemPriority::Rendah);

    // Air: kurang 100% (tinggi ×3) = 300; Selimut: kurang 50% (sedang ×2) = 100; Lauk: kurang 0% = 0
    $result = calc(hundredAdults(), [air(), selimut(), $lauk], [SELIMUT => 50, LAUK => 600]);

    expect($result->score)->toBe(400);
});

it('skips items with zero requirement in the score', function () {
    // Tidak ada bayi/balita → kebutuhan popok 0 → tidak ikut skor (tidak membagi nol)
    $result = calc(hundredAdults(), [popok()]);

    expect(needFor($result, POPOK)->required)->toBe(0.0)
        ->and($result->score)->toBe(0);
});

it('returns needs for every catalog item even before the first report', function () {
    $result = (new NeedCalculator)->calculate(null, [air(), popok()], [AIR => 10], [], null, now_(), true);

    expect($result->needs)->toHaveCount(2)
        ->and(needFor($result, AIR)->required)->toBe(0.0)
        ->and(needFor($result, AIR)->available)->toBe(10.0);
});

it('chooses the lowest-coverage item for the merah reason', function () {
    $counts = new RefugeeCounts(dewasa: 100, balita: 10);
    // Air: 1000 / 1650 = 0,61 hari; Popok: 10 / 50 = 0,2 hari → popok lebih kritis
    $result = calc($counts, [air(), popok()], [AIR => 1000, POPOK => 10]);

    expect($result->status)->toBe(PoskoStatus::Merah)
        ->and($result->reason)->toBe('Popok sekali pakai cukup 0,2 hari');
});
