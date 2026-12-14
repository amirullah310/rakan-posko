<?php

declare(strict_types=1);

use App\Models\Item;
use Database\Seeders\ItemSeeder;
use Inertia\Testing\AssertableInertia as Assert;

it('is public and lists every item standard with its source', function () {
    $this->seed(ItemSeeder::class);

    $this->get(route('about'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('about/index')
            ->has('items', Item::count())
            ->has('items.0', fn (Assert $item) => $item
                ->where('name', 'Air bersih')
                ->where('rate', 15)
                ->where('basis', 'semua pengungsi')
                ->where('daily', true)
                ->where('is_assumption', false)
                ->etc()));
});

it('flags numbers that are still assumptions', function () {
    $this->seed(ItemSeeder::class);

    $this->get(route('about'))
        ->assertInertia(fn (Assert $page) => $page->where(
            'items',
            fn ($items) => collect($items)->firstWhere('name', 'Popok sekali pakai')['is_assumption'] === true,
        ));
});

it('does not flag numbers backed by an official source', function () {
    $this->seed(ItemSeeder::class);

    // Beras bersumber Permensos No. 22 Tahun 2019 Pasal 11 (400 g/orang/hari).
    $this->get(route('about'))
        ->assertInertia(fn (Assert $page) => $page->where(
            'items',
            fn ($items) => collect($items)->firstWhere('name', 'Beras')['is_assumption'] === false,
        ));
});
