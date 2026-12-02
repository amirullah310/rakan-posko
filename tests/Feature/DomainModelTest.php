<?php

declare(strict_types=1);

use App\Enums\PledgeStatus;
use App\Enums\PoskoStatus;
use App\Enums\UserRole;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Models\User;

it('creates domain models through factories with enum casts', function () {
    $posko = Posko::factory()->create();
    $pledge = Pledge::factory()->for($posko)->create();
    StockMovement::factory()->for($posko)->create();

    expect($posko->status)->toBe(PoskoStatus::TidakMelapor)
        ->and($posko->petugas->role)->toBe(UserRole::Petugas)
        ->and($posko->petugas->posko->is($posko))->toBeTrue()
        ->and($pledge->status)->toBe(PledgeStatus::Diklaim)
        ->and($posko->stockMovements)->toHaveCount(1);
});

it('defaults new users to the relawan role', function () {
    expect(User::factory()->create()->fresh()->role)->toBe(UserRole::Relawan);
});

it('picks the latest report by recorded_at, not by arrival order', function () {
    $posko = Posko::factory()->create();

    $newer = PoskoReport::factory()->for($posko)->create(['recorded_at' => now()->subHour()]);
    // Laporan lama yang baru tersinkron belakangan tidak boleh menjadi "terkini"
    PoskoReport::factory()->for($posko)->create(['recorded_at' => now()->subHours(5)]);

    expect($posko->latestReport->is($newer))->toBeTrue();
});

it('only lists verified, non-rejected poskos in the verified scope', function () {
    Posko::factory()->create();
    Posko::factory()->unverified()->create();
    Posko::factory()->rejected()->create();

    expect(Posko::verified()->count())->toBe(1)
        ->and(Posko::pendingVerification()->count())->toBe(1);
});
