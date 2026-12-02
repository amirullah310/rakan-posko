<?php

declare(strict_types=1);

use App\Enums\PledgeStatus;
use App\Enums\PoskoStatus;
use App\Enums\UserRole;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\DemoUserSeeder;
use Database\Seeders\ItemSeeder;
use Illuminate\Support\Facades\Hash;

it('seeds the 12-item catalog with a source note on every item', function () {
    $this->seed(ItemSeeder::class);

    expect(Item::count())->toBe(12)
        ->and(Item::whereNull('source_note')->orWhere('source_note', '')->count())->toBe(0)
        ->and(Item::where('code', 'AIR_BERSIH')->first()->rate)->toBe(15.0);
});

it('does not seed infant formula', function () {
    $this->seed(ItemSeeder::class);

    expect(Item::where('name', 'like', '%formula%')->exists())->toBeFalse();
});

it('seeds demo accounts with the demo password', function () {
    config(['app.demo_password' => 'rahasia-demo']);
    $this->seed(DemoUserSeeder::class);

    $koordinator = User::where('email', 'koordinator@rakanposko.test')->first();

    expect($koordinator->role)->toBe(UserRole::Koordinator)
        ->and(Hash::check('rahasia-demo', $koordinator->password))->toBeTrue()
        ->and(User::where('role', UserRole::Petugas)->count())->toBe(1 + DemoUserSeeder::EXTRA_PETUGAS)
        ->and(User::where('email', 'relawan@rakanposko.test')->first()->role)->toBe(UserRole::Relawan);
});

it('is safe to run the seeders twice', function () {
    $this->seed([ItemSeeder::class, DemoUserSeeder::class]);
    $this->seed([ItemSeeder::class, DemoUserSeeder::class]);

    expect(Item::count())->toBe(12)
        ->and(User::count())->toBe(4 + DemoUserSeeder::EXTRA_PETUGAS);
});

it('seeds demo poskos with the 3/1/3/5 status distribution for the live demo', function () {
    $this->seed(DatabaseSeeder::class);

    $counts = Posko::verified()->get()->countBy(fn (Posko $posko) => $posko->status->value)->all();
    $main = Posko::whereHas('petugas', fn ($q) => $q->where('email', 'posko@rakanposko.test'))->firstOrFail();

    expect($counts)->toEqual(['merah' => 3, 'tidak_melapor' => 1, 'kuning' => 3, 'hijau' => 5])
        ->and(Posko::pendingVerification()->count())->toBe(2)
        ->and($main->status)->toBe(PoskoStatus::Merah)
        ->and($main->status_reason)->toContain('Popok')
        ->and(Pledge::active()->count())->toBe(5)
        ->and(Pledge::where('status', PledgeStatus::Diterima)->count())->toBe(6)
        ->and(Pledge::where('status', PledgeStatus::Batal)->count())->toBe(1);

    Posko::all()->each(fn (Posko $posko) => expect($posko->reports()->count())->toBeBetween(2, 4));
});
