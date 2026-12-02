<?php

use App\Http\Controllers\PoskoAppController;
use App\Http\Controllers\PoskoController;
use App\Http\Controllers\ServiceWorkerController;
use Illuminate\Support\Facades\Route;

// Peta kebutuhan publik (PRD F3.1). Nama rute tetap "home" karena dipakai
// starter kit (logo halaman auth, redirect setelah logout/hapus akun).
Route::inertia('/', 'map/index')->name('home');
Route::get('/poskos/{posko}', [PoskoController::class, 'show'])
    ->whereNumber('posko')
    ->name('poskos.show');

// PWA petugas posko (React SPA mandiri, bukan Inertia) — PRD §12.1
Route::get('/posko-app', PoskoAppController::class)->name('posko-app');
Route::get('/sw.js', [ServiceWorkerController::class, 'serviceWorker'])->name('sw');
Route::get('/manifest.webmanifest', [ServiceWorkerController::class, 'manifest'])->name('pwa.manifest');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');
});

require __DIR__.'/settings.php';
