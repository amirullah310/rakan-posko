<?php

declare(strict_types=1);

use App\Enums\PoskoStatus;
use App\Enums\UserRole;
use App\Models\Posko;
use App\Models\PoskoNeed;
use App\Models\User;
use Database\Seeders\ItemSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function () {
    $this->seed(ItemSeeder::class);
    $this->relawan = User::factory()->create(['phone' => null]);
});

/**
 * Data contoh fiktif untuk test (bukan posko sungguhan).
 *
 * @return array<string, mixed>
 */
function poskoForm(array $overrides = []): array
{
    return [
        'name' => 'Posko Contoh Uji',
        'kabupaten' => 'Aceh Utara',
        'kecamatan' => 'Kecamatan Contoh',
        'gampong' => 'Gampong Contoh',
        'address_note' => 'Dekat meunasah',
        'lat' => 5.1801234,
        'lng' => 97.1409876,
        'phone' => '081234567890',
        'dewasa' => 40, 'anak' => 20, 'balita' => 5, 'bayi' => 2, 'ibu_hamil' => 1, 'lansia' => 6,
        'disabilitas' => 3,
        ...$overrides,
    ];
}

describe('access', function () {
    it('asks guests to log in first', function () {
        $this->get(route('poskos.create'))->assertRedirect(route('login'));
        $this->post(route('poskos.store'), poskoForm())->assertRedirect(route('login'));
        expect(Posko::count())->toBe(0);
    });

    it('shows the form to a relawan and asks for a phone only when missing', function () {
        $this->actingAs($this->relawan)
            ->get(route('poskos.create'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('poskos/create')
                ->where('needsPhone', true)
                ->where('auth.can.registerPosko', true));

        $this->actingAs(User::factory()->create(['phone' => '081111111111']))
            ->get(route('poskos.create'))
            ->assertInertia(fn (Assert $page) => $page->where('needsPhone', false));
    });

    it('forbids petugas who already run a posko and the koordinator', function () {
        $petugas = User::factory()->petugas()->create();
        Posko::factory()->create(['petugas_id' => $petugas->id]);

        foreach ([$petugas, User::factory()->koordinator()->create()] as $user) {
            $this->actingAs($user)->get(route('poskos.create'))->assertForbidden();
            $this->actingAs($user)->post(route('poskos.store'), poskoForm())->assertForbidden();
        }

        expect(Posko::count())->toBe(1);
    });
});

describe('registration', function () {
    it('creates an unverified posko, makes the applicant its petugas and records the first report', function () {
        $this->actingAs($this->relawan)
            ->post(route('poskos.store'), poskoForm())
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('poskos.show', Posko::firstOrFail()));

        $posko = Posko::firstOrFail();
        $this->relawan->refresh();

        expect($posko->petugas_id)->toBe($this->relawan->id)
            ->and($posko->verified_at)->toBeNull()
            ->and($posko->status)->toBe(PoskoStatus::BelumTerverifikasi)
            ->and($posko->total_refugees)->toBe(74)
            ->and($posko->lat)->toBe(5.1801234)
            ->and($this->relawan->role)->toBe(UserRole::Petugas)
            ->and($this->relawan->phone)->toBe('081234567890')
            ->and($posko->reports()->count())->toBe(1)
            ->and($posko->reports()->first()->disabilitas)->toBe(3)
            // kebutuhan sudah dihitung, siap saat posko diverifikasi
            ->and(PoskoNeed::where('posko_id', $posko->id)->where('required_qty', '>', 0)->exists())->toBeTrue();
    });

    it('keeps the new posko off the public map, needs list and detail page until verified', function () {
        $this->actingAs($this->relawan)->post(route('poskos.store'), poskoForm());
        $posko = Posko::firstOrFail();

        // pemilik sendiri boleh melihat detail posko yang menunggu verifikasi
        $this->get(route('poskos.show', $posko))
            ->assertInertia(fn (Assert $page) => $page->where('posko.status', 'belum_terverifikasi'));

        auth()->logout();
        $this->getJson('/api/v1/map/poskos')->assertJsonCount(0, 'data');
        $this->get(route('needs.index'))->assertInertia(fn (Assert $page) => $page->has('needs', 0));
        $this->get(route('poskos.show', $posko))->assertForbidden();
    });

    it('lets the new petugas use the posko app straight away', function () {
        $this->actingAs($this->relawan)->post(route('poskos.store'), poskoForm());

        $this->get(route('dashboard'))->assertRedirect(route('posko-app'));
        $this->get(route('poskos.create'))->assertForbidden();
    });

    it('keeps an existing phone number when the field is left empty', function () {
        $relawan = User::factory()->create(['phone' => '081111111111']);

        $this->actingAs($relawan)
            ->post(route('poskos.store'), poskoForm(['phone' => '']))
            ->assertSessionHasNoErrors();

        expect($relawan->fresh()->phone)->toBe('081111111111');
    });
});

describe('validation', function () {
    it('rejects invalid input with Indonesian messages', function (array $overrides, string $field) {
        $this->actingAs($this->relawan)
            ->post(route('poskos.store'), poskoForm($overrides))
            ->assertSessionHasErrors($field);

        expect(Posko::count())->toBe(0)
            ->and($this->relawan->fresh()->role)->toBe(UserRole::Relawan);
    })->with([
        'no name' => [['name' => ''], 'name'],
        'no point picked' => [['lat' => null, 'lng' => null], 'lat'],
        'point outside Indonesia' => [['lat' => 51.5, 'lng' => -0.12], 'lat'],
        'phone missing' => [['phone' => ''], 'phone'],
        'phone not Indonesian' => [['phone' => '12345'], 'phone'],
        'negative count' => [['anak' => -1], 'anak'],
        'nobody in the posko' => [['dewasa' => 0, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0, 'disabilitas' => 0], 'dewasa'],
        'more disabled than refugees' => [['dewasa' => 1, 'anak' => 0, 'balita' => 0, 'bayi' => 0, 'ibu_hamil' => 0, 'lansia' => 0, 'disabilitas' => 2], 'disabilitas'],
    ]);

    it('explains a missing map point in plain words', function () {
        $this->actingAs($this->relawan)
            ->post(route('poskos.store'), poskoForm(['lat' => null, 'lng' => null]))
            ->assertSessionHasErrors(['lat' => 'Pilih titik lokasi posko di peta.']);
    });
});

describe('relawan sign-up phone (PRD F0)', function () {
    it('stores an optional phone number at registration', function () {
        $this->post(route('register.store'), [
            'name' => 'Relawan Contoh',
            'email' => 'relawan-baru@example.test',
            'phone' => '6281234567890',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertSessionHasNoErrors();

        $user = User::where('email', 'relawan-baru@example.test')->firstOrFail();
        expect($user->phone)->toBe('6281234567890')
            ->and($user->role)->toBe(UserRole::Relawan);
    });

    it('rejects a malformed phone number', function () {
        $this->post(route('register.store'), [
            'name' => 'Relawan Contoh',
            'email' => 'relawan-baru@example.test',
            'phone' => 'bukan-nomor',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertSessionHasErrors('phone');
    });
});
