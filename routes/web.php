<?php

use App\Http\Controllers\AboutController;
use App\Http\Controllers\Coordinator\DashboardController;
use App\Http\Controllers\Coordinator\RecapExportController;
use App\Http\Controllers\Coordinator\VerificationController;
use App\Http\Controllers\CurrentAccountController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\NeedsController;
use App\Http\Controllers\PledgeController;
use App\Http\Controllers\PoskoAppController;
use App\Http\Controllers\PoskoController;
use App\Http\Controllers\ServiceWorkerController;
use Illuminate\Support\Facades\Route;

// Halaman depan: cerita produk + data nyata. Nama rute "home" dipakai starter
// kit (redirect setelah logout/hapus akun).
Route::get('/', LandingController::class)->name('home');

// Peta kebutuhan publik (PRD F3.1)
Route::inertia('/peta', 'map/index')->name('map');
Route::get('/poskos/{posko}', [PoskoController::class, 'show'])
    ->whereNumber('posko')
    ->name('poskos.show');

// Kebutuhan lintas posko (PRD F4.1) — publik, klaim butuh login
Route::get('/kebutuhan', [NeedsController::class, 'index'])->name('needs.index');

// Tentang aplikasi: masalah, solusi, arti nama, standar kebutuhan
Route::get('/tentang', AboutController::class)->name('about');

// PWA petugas posko (React SPA mandiri, bukan Inertia) — PRD §12.1
Route::get('/posko-app', PoskoAppController::class)->name('posko-app');
Route::get('/sw.js', [ServiceWorkerController::class, 'serviceWorker'])->name('sw');
Route::get('/manifest.webmanifest', [ServiceWorkerController::class, 'manifest'])->name('pwa.manifest');

// Akun yang sedang aktif: tujuan bila pengguna yang sudah masuk membuka /login
Route::get('akun', CurrentAccountController::class)->middleware('auth')->name('account.current');

Route::middleware(['auth', 'verified'])->group(function () {
    // Fortify "home": diarahkan ke halaman utama sesuai hak akses
    Route::get('dashboard', HomeController::class)->name('dashboard');

    // Daftarkan Posko (PRD §5 F0) — relawan menjadi petugas posko baru
    Route::get('poskos/create', [PoskoController::class, 'create'])->name('poskos.create');
    Route::post('poskos', [PoskoController::class, 'store'])->name('poskos.store');

    // Klaim bantuan (PRD F4.2–F4.4); otorisasi di Form Request + PledgePolicy
    Route::get('relawan/klaim', [PledgeController::class, 'index'])->name('pledges.index');
    Route::post('pledges', [PledgeController::class, 'store'])->name('pledges.store');
    Route::patch('pledges/{pledge}/status', [PledgeController::class, 'updateStatus'])->name('pledges.status');

    // Koordinator (PRD F5) — Gate "coordinate" dipakai konsisten untuk seluruh grup
    Route::prefix('koordinator')->name('coordinator.')->middleware('can:coordinate')->group(function () {
        Route::get('/', DashboardController::class)->name('dashboard');
        Route::get('verifikasi', [VerificationController::class, 'index'])->name('verification');
        Route::get('rekap.csv', RecapExportController::class)->name('recap');
        Route::patch('poskos/{posko}/verify', [VerificationController::class, 'verify'])->name('poskos.verify');
        Route::patch('poskos/{posko}/reject', [VerificationController::class, 'reject'])->name('poskos.reject');
    });
});

require __DIR__.'/settings.php';
