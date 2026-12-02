<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

/**
 * Tujuan setelah login (Fortify "home" = /dashboard), dibedakan per hak akses.
 * Jika pengguna tadinya membuka halaman lain sebelum diminta login, Fortify
 * mengutamakan halaman itu (redirect "intended").
 */
final class HomeController extends Controller
{
    public function __invoke(Request $request): Response|RedirectResponse
    {
        $user = $request->user();

        if ($user?->can('coordinate')) {
            return to_route('coordinator.dashboard');
        }

        if ($user?->can('use-posko-app')) {
            // PWA bukan halaman Inertia → kunjungan penuh, bukan navigasi Inertia
            return Inertia::location(route('posko-app'));
        }

        return to_route('needs.index');
    }
}
