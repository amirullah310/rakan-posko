<?php

declare(strict_types=1);

use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\User;
use Database\Seeders\ItemSeeder;
use Illuminate\Database\QueryException;
use Inertia\Testing\AssertableInertia as Assert;

describe('no email needed (versi lomba)', function () {
    it('lets a new relawan use the app right after signing up', function () {
        $this->post(route('register.store'), [
            'name' => 'Relawan Baru',
            'email' => 'baru@example.test',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertRedirect(route('dashboard', absolute: false));

        $this->get(route('dashboard'))->assertRedirect(route('needs.index'));
        $this->get(route('pledges.index'))->assertOk();
        $this->get(route('poskos.create'))->assertOk();
    });

    it('does not offer password reset or email verification pages', function () {
        $this->get('/forgot-password')->assertNotFound();
        $this->get('/email/verify')->assertNotFound();
    });
});

describe('login page demo accounts', function () {
    it('shows demo accounts only in demo mode', function () {
        config(['app.demo_mode' => true]);
        $this->get(route('login'))->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('demo.password', config('app.demo_password'))
            ->has('demo.accounts', 3)
            ->where('demo.accounts.0.email', 'koordinator@rakanposko.test'));

        config(['app.demo_mode' => false]);
        $this->get(route('login'))->assertInertia(fn (Assert $page) => $page->where('demo', null));
    });
});

describe('profile phone', function () {
    it('lets a relawan save or clear their phone number', function () {
        $user = User::factory()->create(['phone' => null]);

        $this->actingAs($user)->patch(route('profile.update'), [
            'name' => $user->name, 'email' => $user->email, 'phone' => '+6281234567890',
        ])->assertSessionHasNoErrors();
        expect($user->fresh()->phone)->toBe('+6281234567890');

        $this->actingAs($user)->patch(route('profile.update'), [
            'name' => $user->name, 'email' => $user->email, 'phone' => '',
        ])->assertSessionHasNoErrors();
        expect($user->fresh()->phone)->toBeNull();
    });

    it('requires a valid phone number for petugas', function () {
        $petugas = User::factory()->petugas()->create(['phone' => '081111111111']);

        $this->actingAs($petugas)->patch(route('profile.update'), [
            'name' => $petugas->name, 'email' => $petugas->email, 'phone' => '',
        ])->assertSessionHasErrors('phone');

        $this->actingAs($petugas)->patch(route('profile.update'), [
            'name' => $petugas->name, 'email' => $petugas->email, 'phone' => '12',
        ])->assertSessionHasErrors(['phone' => 'Nomor HP tidak valid. Contoh: 081234567890.']);
    });
});

describe('deleting an account keeps the data trail', function () {
    it('allows deleting an account without any history', function () {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('profile.edit'))
            ->assertInertia(fn (Assert $page) => $page->where('canDeleteAccount', true));

        $this->actingAs($user)
            ->delete(route('profile.destroy'), ['password' => 'password'])
            ->assertRedirect('/');

        expect(User::find($user->id))->toBeNull();
    });

    it('refuses to delete accounts that have a posko, pledges or reports', function (string $who) {
        $this->seed(ItemSeeder::class);
        $user = match ($who) {
            'petugas' => tap(User::factory()->petugas()->create(), fn (User $u) => Posko::factory()->create(['petugas_id' => $u->id])),
            'relawan dengan klaim' => tap(User::factory()->create(), fn (User $u) => Pledge::factory()->create(['volunteer_id' => $u->id])),
            'koordinator' => User::factory()->koordinator()->create(),
        };

        $this->actingAs($user)
            ->get(route('profile.edit'))
            ->assertInertia(fn (Assert $page) => $page->where('canDeleteAccount', false));

        $this->actingAs($user)
            ->delete(route('profile.destroy'), ['password' => 'password'])
            ->assertForbidden();

        expect(User::find($user->id))->not->toBeNull();
    })->with(['petugas', 'relawan dengan klaim', 'koordinator']);

    it('is also protected by the database: reports cannot lose their author', function () {
        $this->seed(ItemSeeder::class);
        $report = PoskoReport::factory()->create();

        expect(fn () => User::whereKey($report->reported_by)->delete())->toThrow(QueryException::class);
        expect(PoskoReport::find($report->id))->not->toBeNull();
    });
});
