<?php

declare(strict_types=1);

use App\Http\Middleware\HandleInertiaRequests;
use App\Models\User;

it('redirects guests to the login page', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

it('sends each role to its own home page after login', function () {
    $this->actingAs(User::factory()->koordinator()->create())
        ->get(route('dashboard'))
        ->assertRedirect(route('coordinator.dashboard'));

    $this->actingAs(User::factory()->create())
        ->get(route('dashboard'))
        ->assertRedirect(route('needs.index'));

    $this->actingAs(User::factory()->petugas()->create())
        ->get(route('dashboard'))
        ->assertRedirect(route('posko-app'));
});

it('uses a full page visit for the posko app because it is not an Inertia page', function () {
    // versi aset harus cocok, kalau tidak Inertia meminta reload halaman yang sama
    $version = (string) app(HandleInertiaRequests::class)->version(request());

    $this->actingAs(User::factory()->petugas()->create())
        ->get(route('dashboard'), ['X-Inertia' => 'true', 'X-Inertia-Version' => $version])
        ->assertStatus(409)
        ->assertHeader('X-Inertia-Location', route('posko-app'));
});

it('still honours the page a user wanted before logging in', function () {
    $user = User::factory()->create();

    $this->get(route('pledges.index'))->assertRedirect(route('login'));

    $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
        ->assertRedirect(route('pledges.index'));
});
