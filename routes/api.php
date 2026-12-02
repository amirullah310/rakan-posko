<?php

use App\Http\Controllers\Api\V1\AuthTokenController;
use App\Http\Controllers\Api\V1\BootstrapController;
use App\Http\Controllers\Api\V1\MapController;
use App\Http\Controllers\Api\V1\PingController;
use App\Http\Controllers\Api\V1\SyncController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API v1 (PRD §13) — prefix /api/v1, JSON, Bearer token Sanctum
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->name('api.v1.')->group(function () {
    // Publik
    Route::get('ping', PingController::class)->name('ping');

    Route::get('map/poskos', MapController::class)
        ->middleware('throttle:map')
        ->name('map.poskos');

    Route::post('auth/token', [AuthTokenController::class, 'store'])
        ->middleware('throttle:api-token')
        ->name('auth.token.store');

    // PWA petugas posko (token ber-ability "posko-app")
    Route::middleware(['auth:sanctum', 'abilities:posko-app'])->group(function () {
        Route::delete('auth/token', [AuthTokenController::class, 'destroy'])->name('auth.token.destroy');
        Route::get('bootstrap', BootstrapController::class)->name('bootstrap');
        Route::post('sync', SyncController::class)->middleware('throttle:sync')->name('sync');
    });
});
