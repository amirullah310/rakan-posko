<?php

declare(strict_types=1);

use App\Enums\PoskoStatus;
use App\Enums\StockMovementType;
use App\Jobs\RecalculatePoskoNeeds;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoNeed;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Services\PoskoNeedsRepository;
use Database\Seeders\ItemSeeder;
use Illuminate\Console\Scheduling\Schedule;

beforeEach(function () {
    $this->seed(ItemSeeder::class);
    $this->air = Item::where('code', 'AIR_BERSIH')->firstOrFail();
    $this->posko = Posko::factory()->create();
});

function needOf(Posko $posko, Item $item): PoskoNeed
{
    return PoskoNeed::where('posko_id', $posko->id)->where('item_id', $item->id)->firstOrFail();
}

it('stores a needs row for every catalog item and caches the status on the posko', function () {
    PoskoReport::factory()->for($this->posko)->create([
        'dewasa' => 100, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0,
        'recorded_at' => now()->subHour(),
    ]);

    app(PoskoNeedsRepository::class)->recalculate($this->posko);
    $this->posko->refresh();

    expect(PoskoNeed::where('posko_id', $this->posko->id)->count())->toBe(Item::count())
        ->and($this->posko->status)->toBe(PoskoStatus::Merah)
        ->and($this->posko->total_refugees)->toBe(100)
        ->and($this->posko->needs_score)->toBeGreaterThan(0)
        ->and($this->posko->needs_updated_at)->not->toBeNull()
        ->and(needOf($this->posko, $this->air)->required_qty)->toBe(4500.0);
});

it('sums stock movements by type and active pledges as in transit', function () {
    PoskoReport::factory()->for($this->posko)->create(['dewasa' => 100, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0]);

    $make = fn (StockMovementType $type, float $qty) => StockMovement::factory()
        ->for($this->posko)->for($this->air)->create(['type' => $type, 'qty' => $qty]);
    $make(StockMovementType::Masuk, 2000);
    $make(StockMovementType::Keluar, 500);
    $make(StockMovementType::Koreksi, -100);

    Pledge::factory()->for($this->posko)->for($this->air)->create(['qty' => 300]);
    Pledge::factory()->dikirim()->for($this->posko)->for($this->air)->create(['qty' => 200]);
    Pledge::factory()->diterima()->for($this->posko)->for($this->air)->create(['qty' => 999]);
    Pledge::factory()->batal()->for($this->posko)->for($this->air)->create(['qty' => 999]);

    app(PoskoNeedsRepository::class)->recalculate($this->posko);
    $need = needOf($this->posko, $this->air);

    expect($need->available_qty)->toBe(1400.0)
        ->and($need->in_transit_qty)->toBe(500.0)
        ->and($need->shortage_qty)->toBe(2600.0);
});

it('uses the report with the latest recorded_at even if it arrived first', function () {
    PoskoReport::factory()->for($this->posko)->create(['dewasa' => 10, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0, 'recorded_at' => now()->subHour()]);
    PoskoReport::factory()->for($this->posko)->create(['dewasa' => 99, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0, 'recorded_at' => now()->subHours(6)]);

    app(PoskoNeedsRepository::class)->recalculate($this->posko);

    expect($this->posko->refresh()->total_refugees)->toBe(10)
        ->and($this->posko->last_report_at->equalTo(now()->subHour()->startOfSecond()))->toBeTrue();
});

it('keeps unverified poskos out of the public statuses', function () {
    $posko = Posko::factory()->unverified()->create();
    PoskoReport::factory()->for($posko)->create();

    app(PoskoNeedsRepository::class)->recalculate($posko);

    expect($posko->refresh()->status)->toBe(PoskoStatus::BelumTerverifikasi);
});

it('recalculates through the queued job', function () {
    (new RecalculatePoskoNeeds($this->posko->id))->handle(app(PoskoNeedsRepository::class));

    expect($this->posko->refresh()->status)->toBe(PoskoStatus::TidakMelapor)
        ->and($this->posko->status_reason)->toBe('Belum pernah melapor');
});

it('recalculates all poskos or one posko from the artisan command', function () {
    $other = Posko::factory()->create();

    $this->artisan('posko:recalculate')->expectsOutput('2 posko dihitung ulang.')->assertSuccessful();
    $this->artisan('posko:recalculate', ['--posko' => $other->id])->expectsOutput('1 posko dihitung ulang.')->assertSuccessful();

    expect($other->refresh()->needs_updated_at)->not->toBeNull();
});

it('schedules the recalculation every 15 minutes', function () {
    $event = collect(app(Schedule::class)->events())
        ->first(fn ($event) => str_contains($event->command ?? '', 'posko:recalculate'));

    expect($event)->not->toBeNull()
        ->and($event->expression)->toBe('*/15 * * * *');
});
