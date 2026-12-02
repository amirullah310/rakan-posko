<?php

declare(strict_types=1);

use App\Enums\PoskoStatus;
use App\Models\Item;
use App\Models\Posko;
use App\Models\PoskoNeed;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\ItemSeeder;
use Inertia\Testing\AssertableInertia as Assert;

it('lists only shortages of verified poskos, most urgent first', function () {
    $this->seed(ItemSeeder::class);
    $air = Item::where('code', 'AIR_BERSIH')->firstOrFail();      // prioritas tinggi
    $terpal = Item::where('code', 'TERPAL')->firstOrFail();       // prioritas rendah

    $hijau = Posko::factory()->create(['status' => PoskoStatus::Hijau]);
    $merah = Posko::factory()->create(['status' => PoskoStatus::Merah]);
    $unverified = Posko::factory()->unverified()->create();

    $need = fn (Posko $p, Item $i, float $shortage) => PoskoNeed::create([
        'posko_id' => $p->id, 'item_id' => $i->id, 'required_qty' => 1000, 'shortage_qty' => $shortage,
    ]);

    $hijauAir = $need($hijau, $air, 900);
    $merahTerpal = $need($merah, $terpal, 999);
    $merahAirSmall = $need($merah, $air, 10);
    $merahAirBig = $need($merah, Item::where('code', 'BERAS')->firstOrFail(), 50);
    $need($merah, Item::where('code', 'SABUN_MANDI')->firstOrFail(), 0);   // cukup → tidak tampil
    $need($unverified, $air, 5000);                                          // belum terverifikasi → tidak tampil

    $this->get(route('needs.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('needs/index')
            ->where('needs', fn ($rows) => collect($rows)->pluck('id')->all() === [
                // merah dulu; di dalamnya prioritas tinggi dulu, lalu kurang terbesar
                $merahAirBig->id, $merahAirSmall->id, $merahTerpal->id,
                $hijauAir->id,
            ])
            ->where('needs.0.posko.status', 'merah')
            ->where('canClaim', false));
});

it('filters by kabupaten, item and posko', function () {
    $this->seed(DatabaseSeeder::class);
    $popok = Item::where('code', 'POPOK')->firstOrFail();
    $posko = Posko::query()->verified()->where('kabupaten', 'Kota Lhokseumawe')->firstOrFail();

    $rows = fn (array $query) => $this->get(route('needs.index', $query))->viewData('page')['props']['needs'];

    expect(collect($rows(['kabupaten' => 'Kota Lhokseumawe']))->pluck('posko.kabupaten')->unique()->all())
        ->toBe(['Kota Lhokseumawe'])
        ->and(collect($rows(['item' => $popok->id]))->pluck('item.id')->unique()->all())->toBe([$popok->id])
        ->and(collect($rows(['posko' => $posko->id]))->pluck('posko.id')->unique()->all())->toBe([$posko->id]);
});

it('offers kabupaten and item options and tells relawan they can claim', function () {
    $this->seed(DatabaseSeeder::class);

    $this->actingAs(User::where('email', 'relawan@rakanposko.test')->firstOrFail())
        ->get(route('needs.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('options.kabupatens', ['Kabupaten Aceh Utara', 'Kota Lhokseumawe'])
            ->has('options.items', 12)
            ->where('canClaim', true));
});

it('does not offer claiming to petugas', function () {
    $this->actingAs(User::factory()->petugas()->create())
        ->get(route('needs.index'))
        ->assertInertia(fn (Assert $page) => $page->where('canClaim', false));
});

it('validates filters', function () {
    $this->get(route('needs.index', ['item' => 'abc']))->assertSessionHasErrors('item');
});

it('shows the claim button on the posko detail page only to those who may claim', function () {
    $posko = Posko::factory()->create();

    $this->get(route('poskos.show', $posko))->assertInertia(fn (Assert $page) => $page->where('canClaim', false));
    $this->actingAs(User::factory()->create())
        ->get(route('poskos.show', $posko))
        ->assertInertia(fn (Assert $page) => $page->where('canClaim', true));
});
