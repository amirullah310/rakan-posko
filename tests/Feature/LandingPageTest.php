<?php

declare(strict_types=1);

use App\Enums\PoskoStatus;
use App\Models\Posko;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Inertia\Testing\AssertableInertia as Assert;

it('shows the landing page with live public data to guests', function () {
    $this->seed(DatabaseSeeder::class);

    $this->get('/')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('landing/index')
            ->where('stats.poskos', Posko::query()->verified()->count())
            ->where('stats.red', Posko::query()->verified()->where('status', PoskoStatus::Merah)->count())
            ->has('stats.vulnerable')
            ->has('poskos', Posko::query()->verified()->count())
            // posko paling mendesak di urutan pertama (sama dengan peta)
            ->where('poskos.0.status', 'merah')
            ->has('urgent', 6)
            ->has('urgent.0.item.code')
            ->where('canClaim', false)
            ->where('canRegisterPosko', true));
});

it('never exposes unverified poskos or petugas contacts on the landing page', function () {
    $hidden = Posko::factory()->unverified()->create(['name' => 'Posko Rahasia']);
    Posko::factory()->create(['status' => PoskoStatus::Merah]);

    $response = $this->get('/')->assertOk();

    expect($response->getContent())->not->toContain('Posko Rahasia')
        ->and($response->getContent())->not->toContain('"phone"');
    $response->assertInertia(fn (Assert $page) => $page->has('poskos', 1));
    expect($hidden->exists)->toBeTrue();
});

it('lets a volunteer claim straight from the landing page', function () {
    $this->actingAs(User::factory()->create())
        ->get('/')
        ->assertInertia(fn (Assert $page) => $page->where('canClaim', true));
});
