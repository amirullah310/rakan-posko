<?php

declare(strict_types=1);

use App\Enums\PoskoStatus;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Models\User;
use Carbon\CarbonImmutable;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\ItemSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->koordinator = User::factory()->koordinator()->create();
});

describe('access', function () {
    it('lets only the koordinator open coordinator pages', function (string $route) {
        $this->get(route($route))->assertRedirect(route('login'));
        $this->actingAs(User::factory()->create())->get(route($route))->assertForbidden();
        $this->actingAs(User::factory()->petugas()->create())->get(route($route))->assertForbidden();
        $this->actingAs($this->koordinator)->get(route($route))->assertOk();
    })->with(['coordinator.dashboard', 'coordinator.verification', 'coordinator.recap']);

    it('forbids non-coordinators from verifying or rejecting', function () {
        $posko = Posko::factory()->unverified()->create();

        $this->actingAs(User::factory()->petugas()->create())
            ->patch(route('coordinator.poskos.verify', $posko))
            ->assertForbidden();
        $this->actingAs(User::factory()->create())
            ->patch(route('coordinator.poskos.reject', $posko))
            ->assertForbidden();

        expect($posko->fresh()->verified_at)->toBeNull()
            ->and($posko->fresh()->rejected_at)->toBeNull();
    });
});

describe('dashboard', function () {
    it('summarises the region from the seeded demo data', function () {
        $this->seed(DatabaseSeeder::class);
        $koordinator = User::where('email', 'koordinator@rakanposko.test')->firstOrFail();

        $this->actingAs($koordinator)
            ->get(route('coordinator.dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('coordinator/dashboard')
                ->where('summary.poskos', 12)
                ->where('summary.pending_verification', 2)
                ->where('summary.red', 3)
                ->where('summary.stale', 1)
                ->where('summary.active_pledges', 5)
                ->has('summary.refugees_by_category', 7)
                // posko kritis = 3 merah + 1 tidak melapor, merah dulu
                ->has('critical', 4)
                ->where('critical.0.status', 'merah')
                ->where('critical.3.status', 'tidak_melapor')
                ->has('critical.0.petugas.phone'));
    });

    it('sums refugees per category from each posko latest report', function () {
        $a = Posko::factory()->create(['total_refugees' => 30]);
        $b = Posko::factory()->create(['total_refugees' => 5]);
        PoskoReport::factory()->for($a)->create(['dewasa' => 99, 'bayi' => 9, 'recorded_at' => now()->subDays(2)]);
        PoskoReport::factory()->for($a)->create([
            'dewasa' => 20, 'anak' => 5, 'balita' => 0, 'bayi' => 5, 'ibu_hamil' => 0, 'lansia' => 0, 'disabilitas' => 2,
            'recorded_at' => now()->subHour(),
        ]);
        PoskoReport::factory()->for($b)->create([
            'dewasa' => 5, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0, 'disabilitas' => 0,
        ]);

        $this->actingAs($this->koordinator)
            ->get(route('coordinator.dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('summary.refugees', 35)
                ->where('summary.refugees_by_category.dewasa', 25)
                ->where('summary.refugees_by_category.bayi', 5)
                ->where('summary.refugees_by_category.disabilitas', 2));
    });

    it('counts pledges received in the last 24 hours', function () {
        $this->seed(ItemSeeder::class);
        Pledge::factory()->diterima()->create(['received_at' => CarbonImmutable::now()->subHours(3)]);
        Pledge::factory()->diterima()->create(['received_at' => CarbonImmutable::now()->subHours(30)]);

        $this->actingAs($this->koordinator)
            ->get(route('coordinator.dashboard'))
            ->assertInertia(fn (Assert $page) => $page->where('summary.received_last_24h', 1));
    });
});

describe('verification', function () {
    it('lists poskos waiting for verification, oldest first', function () {
        $newer = Posko::factory()->unverified()->create(['created_at' => now()->subHour()]);
        $older = Posko::factory()->unverified()->create(['created_at' => now()->subDay()]);
        Posko::factory()->create();             // sudah terverifikasi
        Posko::factory()->rejected()->create(); // sudah ditolak

        $this->actingAs($this->koordinator)
            ->get(route('coordinator.verification'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('coordinator/verification')
                ->has('pending', 2)
                ->where('pending.0.id', $older->id)
                ->where('pending.1.id', $newer->id));
    });

    it('verifies a posko so it appears on the public map with a calculated status', function () {
        $this->seed(ItemSeeder::class);
        $posko = Posko::factory()->unverified()->create();
        PoskoReport::factory()->for($posko)->create(['recorded_at' => now()->subHour()]);

        $this->getJson('/api/v1/map/poskos')->assertJsonCount(0, 'data');

        $this->actingAs($this->koordinator)
            ->patch(route('coordinator.poskos.verify', $posko))
            ->assertRedirect()
            ->assertSessionHasNoErrors();

        $posko->refresh();

        expect($posko->verified_at)->not->toBeNull()
            ->and($posko->status)->not->toBe(PoskoStatus::BelumTerverifikasi);
        $this->getJson('/api/v1/map/poskos')->assertJsonPath('data.0.id', $posko->id);
    });

    it('rejects a posko (soft) so it never appears publicly', function () {
        $posko = Posko::factory()->unverified()->create();

        $this->actingAs($this->koordinator)
            ->patch(route('coordinator.poskos.reject', $posko))
            ->assertSessionHasNoErrors();

        expect($posko->fresh()->rejected_at)->not->toBeNull()
            ->and(Posko::find($posko->id))->not->toBeNull();

        auth()->logout();
        $this->get(route('poskos.show', $posko))->assertForbidden();
    });

    it('refuses to process a posko twice', function () {
        $verified = Posko::factory()->create();
        $rejected = Posko::factory()->rejected()->create();

        $this->actingAs($this->koordinator)
            ->patch(route('coordinator.poskos.reject', $verified))
            ->assertSessionHasErrors('posko');
        $this->actingAs($this->koordinator)
            ->patch(route('coordinator.poskos.verify', $rejected))
            ->assertSessionHasErrors('posko');

        expect($verified->fresh()->rejected_at)->toBeNull()
            ->and($rejected->fresh()->verified_at)->toBeNull();
    });
});

describe('posko history (F5.3)', function () {
    it('shows the last 10 reports and 20 stock movements to the koordinator only', function () {
        $this->seed(ItemSeeder::class);
        $posko = Posko::factory()->create();
        PoskoReport::factory()->for($posko)->count(12)->sequence(fn ($seq) => ['recorded_at' => now()->subHours($seq->index + 1)])->create();
        StockMovement::factory()->for($posko)->count(25)->create();

        $this->actingAs($this->koordinator)
            ->get(route('poskos.show', $posko))
            ->assertInertia(fn (Assert $page) => $page
                ->has('history.reports', 10)
                ->has('history.stock', 20)
                ->has('history.stock.0', fn (Assert $row) => $row->hasAll(['uuid', 'type', 'qty', 'item_code', 'item_name', 'unit', 'note', 'from_pledge', 'recorded_at'])));

        $this->actingAs(User::factory()->create())
            ->get(route('poskos.show', $posko))
            ->assertInertia(fn (Assert $page) => $page->where('history', null));
    });
});
