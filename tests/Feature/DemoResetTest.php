<?php

declare(strict_types=1);

use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;

beforeEach(function () {
    $this->seed(DatabaseSeeder::class);
    $this->seeded = [
        'poskos' => Posko::count(),
        'reports' => PoskoReport::count(),
        'pledges' => Pledge::count(),
        'users' => User::count(),
    ];
});

it('restores the seeded demo data after a trial run', function () {
    // uji coba: juri mendaftar, mendaftarkan posko, dan petugas demo melapor
    $juri = User::factory()->petugas()->create(['email' => 'juri@example.test']);
    $poskoJuri = Posko::factory()->create(['petugas_id' => $juri->id]);
    PoskoReport::factory()->for($poskoJuri)->create(['reported_by' => $juri->id]);
    PoskoReport::factory()->for(Posko::firstOrFail())->create();
    Pledge::factory()->create(['volunteer_id' => User::where('email', 'relawan@rakanposko.test')->value('id')]);

    $this->artisan('demo:reset')->assertSuccessful();

    expect(Posko::count())->toBe($this->seeded['poskos'])
        ->and(PoskoReport::count())->toBe($this->seeded['reports'])
        ->and(Pledge::count())->toBe($this->seeded['pledges'])
        ->and(User::count())->toBe($this->seeded['users'])
        ->and(User::where('email', 'juri@example.test')->exists())->toBeFalse()
        // ID kembali dari 1 sehingga tautan demo tetap sama
        ->and(Posko::min('id'))->toBe(1);
});

it('keeps the demo accounts and the petugas phone login (API token)', function () {
    $petugas = User::where('email', 'posko@rakanposko.test')->firstOrFail();
    $token = $petugas->createToken('hp-demo')->plainTextToken;

    $this->artisan('demo:reset')->assertSuccessful();

    expect(User::whereKey($petugas->id)->exists())->toBeTrue();
    $this->withToken($token)->getJson(route('api.v1.bootstrap'))->assertOk();
});

it('resets roles changed during the trial', function () {
    // relawan demo sempat mendaftarkan posko → menjadi petugas
    $relawan = User::where('email', 'relawan@rakanposko.test')->firstOrFail();
    $relawan->forceFill(['role' => 'petugas'])->save();

    $this->artisan('demo:reset')->assertSuccessful();

    expect($relawan->fresh()->role->value)->toBe('relawan');
});

it('refuses to run in production without --force', function () {
    app()->detectEnvironment(fn () => 'production');

    $this->artisan('demo:reset')->assertFailed();
    expect(Posko::count())->toBe($this->seeded['poskos']);

    $this->artisan('demo:reset', ['--force' => true])->assertSuccessful();
});
