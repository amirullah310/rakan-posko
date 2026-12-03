<?php

declare(strict_types=1);

use App\Enums\PoskoStatus;
use App\Models\Item;
use App\Models\Posko;
use App\Models\PoskoNeed;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\ItemSeeder;

it('lists only verified poskos', function () {
    Posko::factory()->create(['status' => PoskoStatus::Hijau]);
    Posko::factory()->unverified()->create();
    Posko::factory()->rejected()->create();

    $this->getJson('/api/v1/map/poskos')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('summary.poskos', 1);
});

it('returns the documented JSON structure with a short public cache', function () {
    $this->seed(DatabaseSeeder::class);

    $this->getJson('/api/v1/map/poskos')
        ->assertOk()
        ->assertHeader('Cache-Control', 'max-age=5, public')
        ->assertJsonStructure([
            'generated_at',
            'summary' => ['poskos', 'refugees', 'red', 'stale'],
            'data' => [[
                'id', 'name', 'kabupaten', 'kecamatan', 'gampong', 'lat', 'lng', 'status',
                'status_reason', 'total_refugees', 'last_report_at', 'needs_score',
                'top_shortages' => [['item_code', 'item_name', 'unit', 'shortage_qty']],
            ]],
        ])
        ->assertJsonPath('summary.poskos', 12)
        ->assertJsonPath('summary.red', 3)
        ->assertJsonPath('summary.stale', 1);
});

it('orders merah, tidak_melapor, kuning, hijau then by needs_score', function () {
    $make = fn (PoskoStatus $status, int $score) => Posko::factory()->create(['status' => $status, 'needs_score' => $score]);
    $hijau = $make(PoskoStatus::Hijau, 900);
    $kuning = $make(PoskoStatus::Kuning, 10);
    $merahLow = $make(PoskoStatus::Merah, 100);
    $stale = $make(PoskoStatus::TidakMelapor, 0);
    $merahHigh = $make(PoskoStatus::Merah, 500);

    $ids = collect($this->getJson('/api/v1/map/poskos')->json('data'))->pluck('id')->all();

    expect($ids)->toBe([$merahHigh->id, $merahLow->id, $stale->id, $kuning->id, $hijau->id]);
});

it('returns at most 3 top shortages, high priority first', function () {
    $this->seed(ItemSeeder::class);
    $posko = Posko::factory()->create(['status' => PoskoStatus::Merah]);

    foreach (Item::all() as $item) {
        PoskoNeed::create([
            'posko_id' => $posko->id,
            'item_id' => $item->id,
            'required_qty' => 100,
            'shortage_qty' => $item->code === 'TERPAL' ? 999 : 10,
        ]);
    }

    $shortages = $this->getJson('/api/v1/map/poskos')->json('data.0.top_shortages');

    expect($shortages)->toHaveCount(3)
        // Terpal kekurangannya terbesar tetapi prioritas rendah → tidak masuk 3 teratas
        ->and(collect($shortages)->pluck('item_name'))->not->toContain('Terpal');
});

it('filters by kabupaten and status', function () {
    Posko::factory()->create(['kabupaten' => 'Kota Lhokseumawe', 'status' => PoskoStatus::Merah]);
    Posko::factory()->create(['kabupaten' => 'Kabupaten Aceh Utara', 'status' => PoskoStatus::Hijau]);

    $this->getJson('/api/v1/map/poskos?kabupaten=Kabupaten%20Aceh%20Utara')->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/map/poskos?status=merah')->assertJsonCount(1, 'data');
    $this->getJson('/api/v1/map/poskos?status=belum_terverifikasi')->assertUnprocessable();
});

it('responds quickly for 200 poskos (NF1)', function () {
    $this->seed(ItemSeeder::class);
    $items = Item::all();
    Posko::factory()->count(200)->create(['status' => PoskoStatus::Kuning])->each(function (Posko $posko) use ($items) {
        PoskoNeed::insert($items->map(fn (Item $item) => [
            'posko_id' => $posko->id, 'item_id' => $item->id, 'required_qty' => 100, 'shortage_qty' => 5,
        ])->all());
    });

    // Permintaan pertama ikut menanggung boot rute/middleware sekali jalan di
    // proses test; yang diukur adalah permintaan berikutnya (kondisi produksi).
    $this->getJson('/api/v1/map/poskos')->assertOk();

    $start = microtime(true);
    $this->getJson('/api/v1/map/poskos')->assertOk()->assertJsonCount(200, 'data');
    $ms = (microtime(true) - $start) * 1000;

    expect($ms)->toBeLessThan(300);
});
