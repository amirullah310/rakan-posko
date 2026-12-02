<?php

declare(strict_types=1);

use App\Enums\UserRole;
use App\Models\Item;
use App\Models\User;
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
        ->and(User::count())->toBe(3 + DemoUserSeeder::EXTRA_PETUGAS);
});
