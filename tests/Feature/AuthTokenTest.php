<?php

declare(strict_types=1);

use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\StockMovement;
use App\Models\User;
use Database\Seeders\ItemSeeder;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;

function login(string $email, string $password = 'password'): TestResponse
{
    return test()->postJson('/api/v1/auth/token', [
        'email' => $email,
        'password' => $password,
        'device_name' => 'Android Chrome',
    ]);
}

it('issues a 30-day posko-app token with the petugas posko', function () {
    $posko = Posko::factory()->create();

    $response = login($posko->petugas->email)->assertOk();

    $response->assertJsonPath('user.role', 'petugas')
        ->assertJsonPath('posko.id', $posko->id)
        ->assertJsonStructure(['token', 'expires_at', 'user' => ['id', 'name', 'role'], 'posko' => ['id', 'name', 'status']]);

    $token = PersonalAccessToken::findToken($response->json('token'));
    expect($token->abilities)->toBe(['posko-app'])
        ->and($token->expires_at->diffInDays(now(), true))->toBeGreaterThan(29.9);
});

it('issues a token without posko for the koordinator', function () {
    $user = User::factory()->koordinator()->create();

    login($user->email)->assertOk()->assertJsonPath('posko', null);
});

it('rejects relawan with 403', function () {
    $user = User::factory()->create();

    login($user->email)->assertForbidden();
    expect(PersonalAccessToken::count())->toBe(0);
});

it('rejects wrong credentials with 422', function () {
    $user = User::factory()->petugas()->create();

    login($user->email, 'salah')->assertUnprocessable()->assertJsonValidationErrors('email');
    login('tidak-ada@contoh.test')->assertUnprocessable();
});

it('rate limits login attempts to 5 per minute per email and IP', function () {
    $user = User::factory()->petugas()->create();

    foreach (range(1, 5) as $_) {
        login($user->email, 'salah')->assertUnprocessable();
    }

    login($user->email)->assertTooManyRequests();
});

it('revokes the current token on logout', function () {
    $posko = Posko::factory()->create();
    $plain = login($posko->petugas->email)->json('token');

    $this->withToken($plain)->deleteJson('/api/v1/auth/token')->assertNoContent();

    expect(PersonalAccessToken::count())->toBe(0);
});

it('answers ping publicly', function () {
    $this->getJson('/api/v1/ping')->assertOk()->assertJsonPath('ok', true)->assertJsonStructure(['server_time']);
});

it('requires a posko-app token for bootstrap', function () {
    $this->getJson('/api/v1/bootstrap')->assertUnauthorized();

    Sanctum::actingAs(User::factory()->petugas()->create(), ['other']);
    $this->getJson('/api/v1/bootstrap')->assertForbidden();
});

it('returns posko, catalog, stock, latest report and incoming pledges on bootstrap', function () {
    $this->seed(ItemSeeder::class);
    $air = Item::where('code', 'AIR_BERSIH')->firstOrFail();
    $posko = Posko::factory()->create();

    PoskoReport::factory()->for($posko)->create(['recorded_at' => now()->subHours(3), 'dewasa' => 11]);
    PoskoReport::factory()->for($posko)->create(['recorded_at' => now()->subHour(), 'dewasa' => 42]);
    StockMovement::factory()->for($posko)->for($air)->create(['qty' => 300]);
    StockMovement::factory()->keluar()->for($posko)->for($air)->create(['qty' => 100]);
    $incoming = Pledge::factory()->for($posko)->for($air)->create(['qty' => 50]);
    Pledge::factory()->diterima()->for($posko)->for($air)->create();

    Sanctum::actingAs($posko->petugas, ['posko-app']);

    $response = $this->getJson('/api/v1/bootstrap')->assertOk();

    $airStock = collect($response->json('stock'))->firstWhere('item_id', $air->id);

    $response->assertJsonPath('posko.id', $posko->id)
        ->assertJsonCount(12, 'items')
        ->assertJsonCount(12, 'stock')
        ->assertJsonPath('latest_report.dewasa', 42)
        ->assertJsonCount(1, 'incoming_pledges')
        ->assertJsonPath('incoming_pledges.0.uuid', $incoming->uuid)
        ->assertJsonPath('incoming_pledges.0.volunteer_name', $incoming->volunteer->name);

    expect($airStock['available_qty'])->toEqual(200);
});
