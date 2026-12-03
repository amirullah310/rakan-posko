<?php

declare(strict_types=1);

use App\Enums\PledgeStatus;
use App\Enums\PoskoStatus;
use App\Enums\StockMovementType;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Models\SyncBatch;
use App\Models\User;
use Database\Seeders\ItemSeeder;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;

beforeEach(function () {
    $this->seed(ItemSeeder::class);
    $this->air = Item::where('code', 'AIR_BERSIH')->firstOrFail();
    $this->posko = Posko::factory()->create();
    Sanctum::actingAs($this->posko->petugas, ['posko-app']);
});

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function reportPayload(int $poskoId, array $overrides = []): array
{
    return [
        'uuid' => (string) Str::uuid(),
        'posko_id' => $poskoId,
        'dewasa' => 40, 'anak' => 12, 'balita' => 6, 'bayi' => 3, 'ibu_hamil' => 2, 'lansia' => 5,
        'disabilitas' => 1,
        'note' => null,
        'recorded_at' => now()->subMinutes(5)->toIso8601ZuluString(),
        ...$overrides,
    ];
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function stockPayload(int $poskoId, int $itemId, array $overrides = []): array
{
    return [
        'uuid' => (string) Str::uuid(),
        'posko_id' => $poskoId,
        'item_id' => $itemId,
        'type' => 'masuk',
        'qty' => 200,
        'note' => null,
        'recorded_at' => now()->subMinutes(5)->toIso8601ZuluString(),
        ...$overrides,
    ];
}

/**
 * @param  list<array<string, mixed>>  $reports
 * @param  list<array<string, mixed>>  $stock
 * @param  list<array<string, mixed>>  $confirmations
 */
function sync(array $reports = [], array $stock = [], array $confirmations = []): TestResponse
{
    return test()->postJson('/api/v1/sync', [
        'device_id' => 'device-test-1',
        'client_sent_at' => now()->toIso8601ZuluString(),
        'reports' => $reports,
        'stock_movements' => $stock,
        'pledge_confirmations' => $confirmations,
    ]);
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function confirmationPayload(Pledge $pledge, array $overrides = []): array
{
    return [
        'uuid' => (string) Str::uuid(),
        'pledge_uuid' => $pledge->uuid,
        'received_qty' => $pledge->qty,
        'recorded_at' => now()->subMinutes(5)->toIso8601ZuluString(),
        ...$overrides,
    ];
}

it('accepts reports and stock movements and recalculates the posko', function () {
    $report = reportPayload($this->posko->id);
    $stock = stockPayload($this->posko->id, $this->air->id);

    sync([$report], [$stock])
        ->assertOk()
        ->assertJsonPath('accepted', [$report['uuid'], $stock['uuid']])
        ->assertJsonPath('duplicates', [])
        ->assertJsonPath('rejected', [])
        ->assertJsonPath('posko.id', $this->posko->id)
        ->assertJsonStructure(['server_time', 'posko' => ['status', 'status_reason']]);

    $this->posko->refresh();

    expect(PoskoReport::count())->toBe(1)
        ->and(StockMovement::count())->toBe(1)
        ->and($this->posko->total_refugees)->toBe(68)
        ->and($this->posko->status)->toBe(PoskoStatus::Merah)
        ->and($this->posko->last_report_at)->not->toBeNull()
        ->and(SyncBatch::first()->accepted)->toBe(2);
});

it('is idempotent: sending the same batch twice adds no rows', function () {
    $report = reportPayload($this->posko->id);
    $stock = stockPayload($this->posko->id, $this->air->id);

    sync([$report], [$stock])->assertOk();
    sync([$report], [$stock])
        ->assertOk()
        ->assertJsonPath('accepted', [])
        ->assertJsonPath('duplicates', [$report['uuid'], $stock['uuid']]);

    expect(PoskoReport::count())->toBe(1)
        ->and(StockMovement::count())->toBe(1);
});

it('treats a repeated uuid inside one batch as a duplicate', function () {
    $report = reportPayload($this->posko->id);

    sync([$report, $report])->assertOk()->assertJsonPath('duplicates', [$report['uuid']]);

    expect(PoskoReport::count())->toBe(1);
});

it('rejects data for a posko owned by another petugas', function () {
    $other = Posko::factory()->create();
    $report = reportPayload($other->id);

    sync([$report])->assertOk()
        ->assertJsonPath('rejected.0.uuid', $report['uuid'])
        ->assertJsonPath('rejected.0.code', 'forbidden');

    expect(PoskoReport::count())->toBe(0);
});

it('lets the koordinator submit data for any posko', function () {
    Sanctum::actingAs(User::factory()->koordinator()->create(), ['posko-app']);

    sync([reportPayload($this->posko->id)])->assertOk()->assertJsonCount(1, 'accepted');
});

it('rejects records recorded more than 10 minutes in the future (clock skew)', function () {
    $future = reportPayload($this->posko->id, ['recorded_at' => now()->addMinutes(30)->toIso8601ZuluString()]);
    $slightlyAhead = reportPayload($this->posko->id, ['recorded_at' => now()->addMinutes(5)->toIso8601ZuluString()]);

    sync([$future, $slightlyAhead])->assertOk()
        ->assertJsonPath('rejected.0.code', 'clock_skew')
        ->assertJsonPath('accepted', [$slightlyAhead['uuid']]);
});

it('rejects a batch with more than 100 records with 422', function () {
    $reports = array_map(fn () => reportPayload($this->posko->id), range(1, 60));
    $stock = array_map(fn () => stockPayload($this->posko->id, $this->air->id), range(1, 41));

    sync($reports, $stock)->assertUnprocessable();

    expect(PoskoReport::count())->toBe(0);
});

it('rejects a batch with an invalid uuid with 422', function () {
    sync([reportPayload($this->posko->id, ['uuid' => 'bukan-uuid'])])->assertUnprocessable();
});

it('rejects invalid records individually without blocking the valid ones', function () {
    $negative = reportPayload($this->posko->id, ['dewasa' => -1]);
    $tooMany = reportPayload($this->posko->id, ['dewasa' => 10001]);
    $disabilitas = reportPayload($this->posko->id, ['dewasa' => 2, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0, 'disabilitas' => 3]);
    $zeroQty = stockPayload($this->posko->id, $this->air->id, ['qty' => 0]);
    $negativeMasuk = stockPayload($this->posko->id, $this->air->id, ['qty' => -5]);
    $unknownItem = stockPayload($this->posko->id, 99999);
    $valid = reportPayload($this->posko->id);

    $response = sync([$negative, $tooMany, $disabilitas, $valid], [$zeroQty, $negativeMasuk, $unknownItem])->assertOk();

    expect(collect($response->json('rejected'))->pluck('code')->unique()->all())->toBe(['validation'])
        ->and($response->json('rejected'))->toHaveCount(6)
        ->and($response->json('accepted'))->toBe([$valid['uuid']]);
});

it('allows a negative koreksi movement', function () {
    sync([], [stockPayload($this->posko->id, $this->air->id, ['type' => 'koreksi', 'qty' => -20])])
        ->assertOk()->assertJsonCount(1, 'accepted');
});

it('does not move last_report_at backwards when an old report arrives late', function () {
    // jam dibekukan: tanpa ini test bisa gagal bila detik berganti di tengah test
    $this->freezeTime();
    $newer = reportPayload($this->posko->id, ['recorded_at' => now()->subHour()->toIso8601ZuluString(), 'dewasa' => 10]);
    $older = reportPayload($this->posko->id, ['recorded_at' => now()->subHours(5)->toIso8601ZuluString(), 'dewasa' => 99]);

    sync([$newer])->assertOk();
    sync([$older])->assertOk();

    $this->posko->refresh();

    expect($this->posko->last_report_at->equalTo(now()->subHour()->startOfSecond()))->toBeTrue()
        ->and($this->posko->total_refugees)->toBe(10 + 12 + 6 + 3 + 2 + 5);
});

it('requires a posko-app token', function () {
    Sanctum::actingAs($this->posko->petugas, ['other']);

    sync([reportPayload($this->posko->id)])->assertForbidden();
});

describe('pledge confirmations', function () {
    beforeEach(function () {
        $this->pledge = Pledge::factory()->dikirim()->for($this->posko)->for($this->air)->create(['qty' => 500]);
    });

    it('marks the pledge diterima and adds incoming stock with the phone uuid', function () {
        $confirmation = confirmationPayload($this->pledge, ['received_qty' => 480]);

        sync(confirmations: [$confirmation])
            ->assertOk()
            ->assertJsonPath('accepted', [$confirmation['uuid']]);

        $pledge = $this->pledge->fresh();
        $movement = StockMovement::where('uuid', $confirmation['uuid'])->sole();

        expect($pledge->status)->toBe(PledgeStatus::Diterima)
            ->and($pledge->received_qty)->toBe(480.0)
            // waktu konfirmasi di HP, bukan waktu sinkron
            ->and($pledge->received_at->toIso8601ZuluString())->toBe($confirmation['recorded_at'])
            ->and($pledge->events()->latest('id')->first()->user_id)->toBe($this->posko->petugas_id)
            ->and($movement->type)->toBe(StockMovementType::Masuk)
            ->and($movement->qty)->toBe(480.0)
            ->and($movement->pledge_id)->toBe($pledge->id);
    });

    it('also accepts confirmations for pledges still diklaim', function () {
        $pledge = Pledge::factory()->for($this->posko)->for($this->air)->create();

        sync(confirmations: [confirmationPayload($pledge)])->assertJsonCount(1, 'accepted');

        expect($pledge->fresh()->status)->toBe(PledgeStatus::Diterima);
    });

    it('treats a re-sent confirmation as a duplicate', function () {
        $confirmation = confirmationPayload($this->pledge);

        sync(confirmations: [$confirmation])->assertJsonCount(1, 'accepted');
        sync(confirmations: [$confirmation])
            ->assertJsonCount(0, 'accepted')
            ->assertJsonPath('duplicates', [$confirmation['uuid']]);

        expect(StockMovement::where('pledge_id', $this->pledge->id)->count())->toBe(1);
    });

    it('rejects confirming a cancelled pledge as invalid_transition', function () {
        $pledge = Pledge::factory()->batal()->for($this->posko)->for($this->air)->create();
        $confirmation = confirmationPayload($pledge);

        sync(confirmations: [$confirmation])
            ->assertOk()
            ->assertJsonPath('rejected.0.uuid', $confirmation['uuid'])
            ->assertJsonPath('rejected.0.code', 'invalid_transition');

        expect(StockMovement::count())->toBe(0)
            ->and($pledge->fresh()->status)->toBe(PledgeStatus::Batal);
    });

    it('rejects a second confirmation (new uuid) of an already received pledge', function () {
        sync(confirmations: [confirmationPayload($this->pledge)]);

        sync(confirmations: [confirmationPayload($this->pledge)])
            ->assertJsonPath('rejected.0.code', 'invalid_transition');

        expect(StockMovement::where('pledge_id', $this->pledge->id)->count())->toBe(1);
    });

    it('forbids confirming pledges of another posko', function () {
        $other = Pledge::factory()->dikirim()->for($this->air)->create();

        sync(confirmations: [confirmationPayload($other)])
            ->assertJsonPath('rejected.0.code', 'forbidden');

        expect($other->fresh()->status)->toBe(PledgeStatus::Dikirim);
    });

    it('rejects unknown pledges, zero quantities and future timestamps', function () {
        $unknown = confirmationPayload($this->pledge, ['pledge_uuid' => (string) Str::uuid()]);
        $zero = confirmationPayload($this->pledge, ['received_qty' => 0]);
        $future = confirmationPayload($this->pledge, ['recorded_at' => now()->addHour()->toIso8601ZuluString()]);

        $rejected = collect(sync(confirmations: [$unknown, $zero, $future])->json('rejected'))->pluck('code', 'uuid');

        expect($rejected[$unknown['uuid']])->toBe('validation')
            ->and($rejected[$zero['uuid']])->toBe('validation')
            ->and($rejected[$future['uuid']])->toBe('clock_skew')
            ->and($this->pledge->fresh()->status)->toBe(PledgeStatus::Dikirim);
    });

    it('updates the needs so the pledge no longer counts as in transit', function () {
        PoskoReport::factory()->for($this->posko)->create(['recorded_at' => now()->subHour()]);

        sync(confirmations: [confirmationPayload($this->pledge)]);

        $need = $this->posko->needs()->where('item_id', $this->air->id)->sole();

        expect($need->in_transit_qty)->toBe(0.0)
            ->and($need->available_qty)->toBe(500.0);
    });
});
