<?php

declare(strict_types=1);

use App\Enums\PledgeStatus;
use App\Enums\StockMovementType;
use App\Exceptions\InvalidPledgeTransition;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoNeed;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\PledgeService;
use App\Services\PoskoNeedsRepository;
use Carbon\CarbonImmutable;
use Database\Seeders\ItemSeeder;
use Illuminate\Validation\ValidationException;

beforeEach(function () {
    $this->seed(ItemSeeder::class);
    $this->air = Item::where('code', 'AIR_BERSIH')->firstOrFail();
    $this->petugas = User::factory()->petugas()->create();
    $this->posko = Posko::factory()->create(['petugas_id' => $this->petugas->id]);
    $this->relawan = User::factory()->create();

    // 100 dewasa × 15 L × 3 hari = 4.500 liter air, stok kosong → kurang 4.500
    PoskoReport::factory()->for($this->posko)->create([
        'dewasa' => 100, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0,
        'recorded_at' => now()->subHour(),
    ]);
    app(PoskoNeedsRepository::class)->recalculate($this->posko);

    $this->service = app(PledgeService::class);
});

function airNeed(Posko $posko, Item $item): PoskoNeed
{
    return PoskoNeed::where('posko_id', $posko->id)->where('item_id', $item->id)->firstOrFail();
}

describe('claim', function () {
    it('creates a diklaim pledge, logs the event and reduces the shortage immediately', function () {
        $pledge = $this->service->claim($this->relawan, $this->posko, $this->air, 1000, note: 'Truk tangki');

        $need = airNeed($this->posko, $this->air);

        expect($pledge->status)->toBe(PledgeStatus::Diklaim)
            ->and($pledge->volunteer_id)->toBe($this->relawan->id)
            ->and($pledge->events()->count())->toBe(1)
            ->and($pledge->events()->first()->from_status)->toBeNull()
            ->and($need->in_transit_qty)->toBe(1000.0)
            ->and($need->shortage_qty)->toBe(3500.0);
    });

    it('rejects a claim larger than the current shortage', function () {
        expect(fn () => $this->service->claim($this->relawan, $this->posko, $this->air, 4500.5))
            ->toThrow(ValidationException::class, 'Jumlah melebihi kekurangan saat ini (4.500 liter).');

        expect(Pledge::count())->toBe(0);
    });

    it('never lets consecutive claims exceed the shortage', function () {
        $this->service->claim($this->relawan, $this->posko, $this->air, 3000);
        $other = User::factory()->create();

        // relawan kedua membaca kekurangan yang sudah dikurangi klaim pertama
        expect(fn () => $this->service->claim($other, $this->posko, $this->air, 2000))
            ->toThrow(ValidationException::class, '1.500 liter');

        $this->service->claim($other, $this->posko, $this->air, 1500);

        expect(Pledge::sum('qty'))->toEqual(4500)
            ->and(airNeed($this->posko, $this->air)->shortage_qty)->toBe(0.0);

        expect(fn () => $this->service->claim($other, $this->posko, $this->air, 1))
            ->toThrow(ValidationException::class, 'Kebutuhan barang ini sudah terpenuhi.');
    });

    it('rejects claims for unverified poskos', function () {
        $posko = Posko::factory()->unverified()->create();

        expect(fn () => $this->service->claim($this->relawan, $posko, $this->air, 1))
            ->toThrow(ValidationException::class, 'belum terverifikasi');
    });
});

describe('transition', function () {
    beforeEach(function () {
        $this->pledge = $this->service->claim($this->relawan, $this->posko, $this->air, 1000);
    });

    it('marks a pledge as shipped', function () {
        $pledge = $this->service->transition($this->pledge, PledgeStatus::Dikirim, $this->relawan);

        expect($pledge->status)->toBe(PledgeStatus::Dikirim)
            ->and($pledge->shipped_at)->not->toBeNull()
            ->and($pledge->events()->latest('id')->first()->to_status)->toBe(PledgeStatus::Dikirim)
            // masih dalam perjalanan → tetap mengurangi kekurangan
            ->and(airNeed($this->posko, $this->air)->shortage_qty)->toBe(3500.0);
    });

    it('turns a received pledge into incoming stock', function () {
        $this->service->transition($this->pledge, PledgeStatus::Dikirim, $this->relawan);
        $pledge = $this->service->transition($this->pledge, PledgeStatus::Diterima, $this->petugas, receivedQty: 900);

        $movement = StockMovement::where('pledge_id', $pledge->id)->sole();
        $need = airNeed($this->posko, $this->air);

        expect($pledge->status)->toBe(PledgeStatus::Diterima)
            ->and($pledge->received_qty)->toBe(900.0)
            ->and($movement->type)->toBe(StockMovementType::Masuk)
            ->and($movement->qty)->toBe(900.0)
            ->and($movement->recorded_by)->toBe($this->petugas->id)
            ->and($need->available_qty)->toBe(900.0)
            ->and($need->in_transit_qty)->toBe(0.0)
            ->and($need->shortage_qty)->toBe(3600.0);
    });

    it('defaults the received quantity to the claimed quantity and accepts the phone uuid', function () {
        $uuid = (string) Str::uuid();
        $this->service->transition($this->pledge, PledgeStatus::Diterima, $this->petugas, stockUuid: $uuid);

        expect(StockMovement::where('uuid', $uuid)->sole()->qty)->toBe(1000.0)
            ->and($this->pledge->fresh()->shipped_at)->not->toBeNull();
    });

    it('records who cancelled the pledge', function () {
        $this->service->transition($this->pledge, PledgeStatus::Batal, $this->relawan);
        expect($this->pledge->fresh()->cancel_reason)->toBe(Pledge::CANCEL_REASON_RELAWAN)
            ->and(airNeed($this->posko, $this->air)->shortage_qty)->toBe(4500.0);

        $other = $this->service->claim($this->relawan, $this->posko, $this->air, 10);
        $this->service->transition($other, PledgeStatus::Batal, User::factory()->koordinator()->create());
        expect($other->fresh()->cancel_reason)->toBe(Pledge::CANCEL_REASON_KOORDINATOR);
    });

    it('rejects transitions the state machine does not allow', function (PledgeStatus $from, PledgeStatus $to) {
        $pledge = Pledge::factory()->for($this->posko)->for($this->air)->create(['status' => $from]);

        expect(fn () => $this->service->transition($pledge, $to, $this->petugas))
            ->toThrow(InvalidPledgeTransition::class, 'Perubahan status tidak valid');

        expect($pledge->fresh()->status)->toBe($from)
            ->and($pledge->events()->count())->toBe(0);
    })->with([
        'diterima → batal' => [PledgeStatus::Diterima, PledgeStatus::Batal],
        'batal → dikirim' => [PledgeStatus::Batal, PledgeStatus::Dikirim],
        'dikirim → diklaim' => [PledgeStatus::Dikirim, PledgeStatus::Diklaim],
        'diterima → diterima' => [PledgeStatus::Diterima, PledgeStatus::Diterima],
    ]);

    it('answers HTTP 422 for an invalid transition', function () {
        expect((new InvalidPledgeTransition(validator([], [])))->status)->toBe(422);
    });
});

describe('expireStale', function () {
    it('cancels diklaim pledges untouched for more than 48 hours', function () {
        $now = CarbonImmutable::now();
        $stale = Pledge::factory()->for($this->posko)->for($this->air)->create(['updated_at' => $now->subHours(49)]);
        $fresh = Pledge::factory()->for($this->posko)->for($this->air)->create(['updated_at' => $now->subHours(47)]);
        $shipped = Pledge::factory()->dikirim()->for($this->posko)->for($this->air)->create(['updated_at' => $now->subHours(72)]);

        expect($this->service->expireStale($now))->toBe(1);

        expect($stale->fresh())
            ->status->toBe(PledgeStatus::Batal)
            ->cancel_reason->toBe(Pledge::CANCEL_REASON_EXPIRED)
            ->and($stale->events()->sole()->user_id)->toBeNull()
            ->and($fresh->fresh()->status)->toBe(PledgeStatus::Diklaim)
            ->and($shipped->fresh()->status)->toBe(PledgeStatus::Dikirim);
    });
});

describe('policy', function () {
    beforeEach(function () {
        $this->pledge = Pledge::factory()->for($this->posko)->for($this->air)->create(['volunteer_id' => $this->relawan->id]);
        $this->koordinator = User::factory()->koordinator()->create();
        $this->otherPetugas = User::factory()->petugas()->create();
    });

    it('lets relawan and koordinator claim, but not petugas', function () {
        expect($this->relawan->can('create', Pledge::class))->toBeTrue()
            ->and($this->koordinator->can('create', Pledge::class))->toBeTrue()
            ->and($this->petugas->can('create', Pledge::class))->toBeFalse();
    });

    it('lets only the owner mark the pledge as shipped', function () {
        expect($this->relawan->can('markShipped', $this->pledge))->toBeTrue()
            ->and(User::factory()->create()->can('markShipped', $this->pledge))->toBeFalse()
            ->and($this->koordinator->can('markShipped', $this->pledge))->toBeFalse();
    });

    it('lets the receiving petugas or the koordinator confirm receipt', function () {
        expect($this->petugas->can('confirmReceived', $this->pledge))->toBeTrue()
            ->and($this->koordinator->can('confirmReceived', $this->pledge))->toBeTrue()
            ->and($this->otherPetugas->can('confirmReceived', $this->pledge))->toBeFalse()
            ->and($this->relawan->can('confirmReceived', $this->pledge))->toBeFalse();
    });

    it('lets the owner or the koordinator cancel', function () {
        expect($this->relawan->can('cancel', $this->pledge))->toBeTrue()
            ->and($this->koordinator->can('cancel', $this->pledge))->toBeTrue()
            ->and($this->petugas->can('cancel', $this->pledge))->toBeFalse();
    });

    it('shows the pledge to owner, receiving petugas and koordinator only', function () {
        expect($this->relawan->can('view', $this->pledge))->toBeTrue()
            ->and($this->petugas->can('view', $this->pledge))->toBeTrue()
            ->and($this->koordinator->can('view', $this->pledge))->toBeTrue()
            ->and($this->otherPetugas->can('view', $this->pledge))->toBeFalse();
    });
});
