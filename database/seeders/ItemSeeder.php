<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Enums\ItemBasis;
use App\Enums\ItemConsumption;
use App\Enums\ItemPriority;
use App\Models\Item;
use Illuminate\Database\Seeder;

/**
 * Katalog barang awal (PRD §11.6).
 *
 * PERHATIAN: angka `rate` selain air bersih (Sphere) dan beras (Permensos 22/2019) adalah ASUMSI dan wajib
 * divalidasi tim sebelum proposal final. Setiap item menyimpan `source_note`.
 *
 * Susu formula sengaja TIDAK dimasukkan: pedoman pemberian makan bayi dalam
 * situasi darurat menganjurkan perlindungan ASI (lihat catatan etis PRD §11.6).
 */
final class ItemSeeder extends Seeder
{
    public function run(): void
    {
        foreach ($this->catalog() as $index => $item) {
            Item::updateOrCreate(
                ['code' => $item['code']],
                [...$item, 'sort_order' => $index + 1],
            );
        }
    }

    /**
     * @return list<array{code: string, name: string, unit: string, basis: ItemBasis, consumption: ItemConsumption, rate: float, priority: ItemPriority, source_note: string}>
     */
    private function catalog(): array
    {
        return [
            [
                'code' => 'AIR_BERSIH', 'name' => 'Air bersih', 'unit' => 'liter',
                'basis' => ItemBasis::Semua, 'consumption' => ItemConsumption::Harian, 'rate' => 15,
                'priority' => ItemPriority::Tinggi,
                'source_note' => 'Standar minimum Sphere: 15 L/orang/hari (minum, masak, kebersihan)',
            ],
            [
                'code' => 'BERAS', 'name' => 'Beras', 'unit' => 'kg',
                'basis' => ItemBasis::NonBayi, 'consumption' => ItemConsumption::Harian, 'rate' => 0.4,
                'priority' => ItemPriority::Tinggi,
                'source_note' => 'Permensos No. 22 Tahun 2019 Pasal 11: indeks bantuan beras 400 g/orang/hari',
            ],
            [
                'code' => 'LAUK_SIAP_SAJI', 'name' => 'Lauk siap saji', 'unit' => 'bungkus',
                'basis' => ItemBasis::NonBayi, 'consumption' => ItemConsumption::Harian, 'rate' => 2,
                'priority' => ItemPriority::Sedang,
                'source_note' => 'ASUMSI',
            ],
            [
                'code' => 'MPASI', 'name' => 'Makanan pendamping ASI', 'unit' => 'bungkus',
                'basis' => ItemBasis::Balita, 'consumption' => ItemConsumption::Harian, 'rate' => 3,
                'priority' => ItemPriority::Tinggi,
                'source_note' => 'ASUMSI',
            ],
            [
                'code' => 'POPOK', 'name' => 'Popok sekali pakai', 'unit' => 'pcs',
                'basis' => ItemBasis::BayiBalita, 'consumption' => ItemConsumption::Harian, 'rate' => 5,
                'priority' => ItemPriority::Tinggi,
                'source_note' => 'ASUMSI',
            ],
            [
                'code' => 'SUSU_IBU_HAMIL', 'name' => 'Susu ibu hamil', 'unit' => 'gram',
                'basis' => ItemBasis::IbuHamil, 'consumption' => ItemConsumption::Harian, 'rate' => 50,
                'priority' => ItemPriority::Sedang,
                'source_note' => 'ASUMSI',
            ],
            [
                'code' => 'SABUN_MANDI', 'name' => 'Sabun mandi', 'unit' => 'batang',
                'basis' => ItemBasis::Semua, 'consumption' => ItemConsumption::Sekali, 'rate' => 1,
                'priority' => ItemPriority::Sedang,
                'source_note' => 'ASUMSI (Sphere: ±250 g sabun mandi/orang/bulan)',
            ],
            [
                'code' => 'SELIMUT', 'name' => 'Selimut', 'unit' => 'lembar',
                'basis' => ItemBasis::Semua, 'consumption' => ItemConsumption::Sekali, 'rate' => 1,
                'priority' => ItemPriority::Sedang,
                'source_note' => 'ASUMSI',
            ],
            [
                'code' => 'TIKAR', 'name' => 'Tikar/alas tidur', 'unit' => 'lembar',
                'basis' => ItemBasis::Semua, 'consumption' => ItemConsumption::Sekali, 'rate' => 0.2,
                'priority' => ItemPriority::Sedang,
                'source_note' => 'ASUMSI (1 tikar per 5 orang)',
            ],
            [
                'code' => 'PEMBALUT', 'name' => 'Pembalut', 'unit' => 'pack',
                'basis' => ItemBasis::NonBayi, 'consumption' => ItemConsumption::Sekali, 'rate' => 0.2,
                'priority' => ItemPriority::Rendah,
                'source_note' => 'ASUMSI (kasar; tidak ada data jenis kelamin)',
            ],
            [
                'code' => 'OBAT_DASAR', 'name' => 'Paket obat dasar', 'unit' => 'paket',
                'basis' => ItemBasis::Semua, 'consumption' => ItemConsumption::Sekali, 'rate' => 0.02,
                'priority' => ItemPriority::Sedang,
                'source_note' => 'ASUMSI (1 paket per 50 orang)',
            ],
            [
                'code' => 'TERPAL', 'name' => 'Terpal', 'unit' => 'lembar',
                'basis' => ItemBasis::Semua, 'consumption' => ItemConsumption::Sekali, 'rate' => 0.1,
                'priority' => ItemPriority::Rendah,
                'source_note' => 'ASUMSI',
            ],
        ];
    }
}
