<?php

declare(strict_types=1);

use App\Enums\PledgeStatus;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoNeed;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\PoskoNeedsRepository;
use Database\Seeders\ItemSeeder;
use Illuminate\Console\Scheduling\Schedule;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed(ItemSeeder::class);
    $this->air = Item::where('code', 'AIR_BERSIH')->firstOrFail();
    $this->petugas = User::factory()->petugas()->create();
    $this->posko = Posko::factory()->create(['petugas_id' => $this->petugas->id]);
    $this->relawan = User::factory()->create();

    // kekurangan air: 4.500 liter
    PoskoReport::factory()->for($this->posko)->create([
        'dewasa' => 100, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0,
        'recorded_at' => now()->subHour(),
    ]);
    app(PoskoNeedsRepository::class)->recalculate($this->posko);
});

function claimAir(array $overrides = []): array
{
    return [
        'posko_id' => test()->posko->id,
        'item_id' => test()->air->id,
        'qty' => 1000,
        ...$overrides,
    ];
}

describe('POST /pledges', function () {
    it('lets a relawan claim and redirects to their pledge list', function () {
        $this->actingAs($this->relawan)
            ->post(route('pledges.store'), claimAir(['eta' => now()->addDay()->toIso8601String(), 'note' => 'Mobil bak']))
            ->assertRedirect(route('pledges.index'))
            ->assertSessionHasNoErrors();

        $pledge = Pledge::sole();

        expect($pledge->volunteer_id)->toBe($this->relawan->id)
            ->and($pledge->status)->toBe(PledgeStatus::Diklaim)
            ->and($pledge->note)->toBe('Mobil bak')
            ->and(PoskoNeed::where('posko_id', $this->posko->id)->where('item_id', $this->air->id)->value('shortage_qty'))
            ->toEqual(3500);
    });

    it('rejects a claim larger than the shortage', function () {
        $this->actingAs($this->relawan)
            ->from(route('poskos.show', $this->posko))
            ->post(route('pledges.store'), claimAir(['qty' => 5000]))
            ->assertRedirect(route('poskos.show', $this->posko))
            ->assertSessionHasErrors(['qty' => 'Jumlah melebihi kekurangan saat ini (4.500 liter).']);

        expect(Pledge::count())->toBe(0);
    });

    it('does not let two claims together exceed the shortage', function () {
        $other = User::factory()->create();

        $this->actingAs($this->relawan)->post(route('pledges.store'), claimAir(['qty' => 4000]))->assertSessionHasNoErrors();
        $this->actingAs($other)->post(route('pledges.store'), claimAir(['qty' => 1000]))->assertSessionHasErrors('qty');
        $this->actingAs($other)->post(route('pledges.store'), claimAir(['qty' => 500]))->assertSessionHasNoErrors();

        expect(Pledge::sum('qty'))->toEqual(4500);
    });

    it('validates the form', function (array $data, string $field) {
        $this->actingAs($this->relawan)
            ->post(route('pledges.store'), claimAir($data))
            ->assertSessionHasErrors($field);
    })->with([
        'qty below 1' => [['qty' => 0.5], 'qty'],
        'qty with 2 decimals' => [['qty' => 1.25], 'qty'],
        'eta in the past' => [['eta' => '2020-01-01 00:00:00'], 'eta'],
        'note too long' => [['note' => str_repeat('a', 256)], 'note'],
        'unknown item' => [['item_id' => 999], 'item_id'],
    ]);

    it('forbids petugas from claiming and redirects guests to login', function () {
        $this->actingAs($this->petugas)->post(route('pledges.store'), claimAir())->assertForbidden();
        auth()->logout();
        $this->post(route('pledges.store'), claimAir())->assertRedirect(route('login'));
    });
});

describe('PATCH /pledges/{pledge}/status', function () {
    beforeEach(function () {
        $this->actingAs($this->relawan)->post(route('pledges.store'), claimAir());
        $this->pledge = Pledge::sole();
    });

    it('runs the full flow: diklaim → dikirim → diterima', function () {
        $this->actingAs($this->relawan)
            ->patch(route('pledges.status', $this->pledge), ['status' => 'dikirim'])
            ->assertSessionHasNoErrors();

        $this->actingAs($this->petugas)
            ->patch(route('pledges.status', $this->pledge), ['status' => 'diterima', 'received_qty' => 950])
            ->assertSessionHasNoErrors();

        $pledge = $this->pledge->fresh();

        expect($pledge->status)->toBe(PledgeStatus::Diterima)
            ->and($pledge->received_qty)->toBe(950.0)
            ->and($pledge->events()->pluck('to_status')->map->value->all())->toBe(['diklaim', 'dikirim', 'diterima'])
            ->and(StockMovement::where('pledge_id', $pledge->id)->value('qty'))->toEqual(950);
    });

    it('answers 422 for a transition the state machine forbids', function () {
        $this->actingAs($this->relawan)->patch(route('pledges.status', $this->pledge), ['status' => 'batal']);

        $this->actingAs($this->relawan)
            ->patchJson(route('pledges.status', $this->pledge), ['status' => 'dikirim'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.status.0', 'Perubahan status tidak valid (Batal → Dikirim).');
    });

    it('authorizes each target status separately', function () {
        $stranger = User::factory()->create();

        // hanya pemilik yang menandai dikirim
        $this->actingAs($stranger)->patch(route('pledges.status', $this->pledge), ['status' => 'dikirim'])->assertForbidden();
        // relawan tidak bisa mengonfirmasi penerimaan
        $this->actingAs($this->relawan)->patch(route('pledges.status', $this->pledge), ['status' => 'diterima'])->assertForbidden();
        // petugas lain tidak bisa mengonfirmasi untuk posko orang lain
        $this->actingAs(User::factory()->petugas()->create())
            ->patch(route('pledges.status', $this->pledge), ['status' => 'diterima'])->assertForbidden();
        // koordinator boleh membatalkan
        $this->actingAs(User::factory()->koordinator()->create())
            ->patch(route('pledges.status', $this->pledge), ['status' => 'batal'])->assertSessionHasNoErrors();

        expect($this->pledge->fresh()->cancel_reason)->toBe(Pledge::CANCEL_REASON_KOORDINATOR);
    });

    it('rejects unknown statuses and received_qty outside diterima', function () {
        $this->actingAs($this->relawan)
            ->patch(route('pledges.status', $this->pledge), ['status' => 'diklaim'])
            ->assertSessionHasErrors('status');
        $this->actingAs($this->relawan)
            ->patch(route('pledges.status', $this->pledge), ['status' => 'hilang'])
            ->assertSessionHasErrors('status');
        $this->actingAs($this->relawan)
            ->patch(route('pledges.status', $this->pledge), ['status' => 'dikirim', 'received_qty' => 5])
            ->assertSessionHasErrors('received_qty');
    });
});

describe('GET /relawan/klaim', function () {
    it('lists only my pledges with the actions I may take', function () {
        $mine = Pledge::factory()->for($this->posko)->for($this->air)->create(['volunteer_id' => $this->relawan->id]);
        Pledge::factory()->for($this->posko)->for($this->air)->create();

        $this->actingAs($this->relawan)
            ->get(route('pledges.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('pledges/index')
                ->has('pledges', 1)
                ->where('pledges.0.id', $mine->id)
                ->where('pledges.0.posko.name', $this->posko->name)
                // relawan: kirim/batal, tidak bisa konfirmasi diterima
                ->where('pledges.0.allowed_transitions', ['dikirim', 'batal']));
    });

    it('lists active pledges before finished ones', function () {
        $done = Pledge::factory()->diterima()->for($this->posko)->for($this->air)->create(['volunteer_id' => $this->relawan->id]);
        $active = Pledge::factory()->for($this->posko)->for($this->air)->create(['volunteer_id' => $this->relawan->id]);
        $cancelled = Pledge::factory()->batal()->for($this->posko)->for($this->air)->create(['volunteer_id' => $this->relawan->id]);

        $this->actingAs($this->relawan)
            ->get(route('pledges.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('pledges.0.id', $active->id)
                ->where('pledges.0.allowed_transitions', ['dikirim', 'batal'])
                ->where('pledges.1.id', $cancelled->id)
                ->where('pledges.1.allowed_transitions', [])
                ->where('pledges.2.id', $done->id));
    });
});

describe('pledges:expire', function () {
    it('cancels diklaim pledges idle for more than 48 hours', function () {
        $stale = Pledge::factory()->for($this->posko)->for($this->air)->create(['updated_at' => now()->subHours(49)]);

        $this->artisan('pledges:expire')
            ->expectsOutputToContain('1 klaim kedaluwarsa dibatalkan.')
            ->assertSuccessful();

        expect($stale->fresh()->status)->toBe(PledgeStatus::Batal)
            ->and($stale->fresh()->cancel_reason)->toBe(Pledge::CANCEL_REASON_EXPIRED);
    });

    it('is scheduled hourly', function () {
        $event = collect(app(Schedule::class)->events())
            ->first(fn ($e) => str_contains($e->command ?? '', 'pledges:expire'));

        expect($event)->not->toBeNull()
            ->and($event->expression)->toBe('0 * * * *');
    });
});
