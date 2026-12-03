<?php

declare(strict_types=1);

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

it('sends a signed-in user who opens the login page to the current account page', function () {
    $petugas = User::factory()->petugas()->create();

    // Sebelumnya: /login → /dashboard → /posko-app, sehingga form masuk web tidak pernah muncul
    $this->actingAs($petugas)->get(route('login'))->assertRedirect(route('account.current'));

    $this->actingAs($petugas)->get(route('account.current'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/current-account')
            ->where('forbidden', false)
            ->where('account.name', $petugas->name)
            ->where('account.role', 'Petugas Posko'));
});

it('asks guests to sign in before showing the current account page', function () {
    $this->get(route('account.current'))->assertRedirect(route('login'));
});

it('explains a forbidden page in Indonesian and names the active account', function () {
    $relawan = User::factory()->create();

    $this->actingAs($relawan)->get(route('coordinator.dashboard'))
        ->assertForbidden()
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/current-account')
            ->where('forbidden', true)
            ->where('account.email', $relawan->email)
            ->where('account.role', 'Relawan'));
});

it('keeps JSON 403 responses for the API', function () {
    $relawan = User::factory()->create();

    $this->postJson('/api/v1/auth/token', [
        'email' => $relawan->email,
        'password' => 'password',
        'device_name' => 'test',
    ])->assertForbidden()->assertJsonStructure(['message']);
});
