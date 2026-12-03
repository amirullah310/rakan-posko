<?php

declare(strict_types=1);

use App\Models\Posko;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Inertia\Testing\AssertableInertia as Assert;

it('shows a verified posko with refugees and the full needs table to guests', function () {
    $this->seed(DatabaseSeeder::class);
    $posko = Posko::query()->verified()->where('status', 'merah')->firstOrFail();

    $this->get(route('poskos.show', $posko))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('poskos/show')
            ->where('posko.id', $posko->id)
            ->where('posko.status', 'merah')
            ->where('posko.verified', true)
            ->has('posko.latest_report.bayi')
            ->has('posko.needs', 12)
            ->has('posko.needs.0', fn (Assert $need) => $need
                ->hasAll([
                    'item_id', 'item_code', 'item_name', 'unit', 'priority', 'consumption', 'required_qty',
                    'available_qty', 'in_transit_qty', 'shortage_qty', 'coverage_days',
                ]))
            // kontak petugas tidak untuk publik
            ->missing('posko.petugas'));
});

it('hides unverified and rejected poskos from guests and volunteers', function () {
    $unverified = Posko::factory()->unverified()->create();
    $rejected = Posko::factory()->rejected()->create();

    $this->get(route('poskos.show', $unverified))->assertForbidden();
    $this->get(route('poskos.show', $rejected))->assertForbidden();
    $this->actingAs(User::factory()->create())
        ->get(route('poskos.show', $unverified))
        ->assertForbidden();
});

it('lets the coordinator see unverified poskos and the petugas contact', function () {
    $petugas = User::factory()->petugas()->create(['phone' => '081234567890']);
    $posko = Posko::factory()->unverified()->create(['petugas_id' => $petugas->id]);

    $this->actingAs(User::factory()->koordinator()->create())
        ->get(route('poskos.show', $posko))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('posko.verified', false)
            ->where('posko.petugas.phone', '081234567890'));
});

it('lets the petugas see their own unverified posko', function () {
    $petugas = User::factory()->petugas()->create();
    $posko = Posko::factory()->unverified()->create(['petugas_id' => $petugas->id]);

    $this->actingAs($petugas)->get(route('poskos.show', $posko))->assertOk();
});

it('returns 404 for unknown poskos', function () {
    $this->get('/poskos/999999')->assertNotFound();
});
