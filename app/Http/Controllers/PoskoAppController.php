<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Contracts\View\View;

/**
 * Shell HTML untuk PWA petugas posko. Login terjadi di dalam PWA (token API),
 * sehingga halaman ini publik dan tidak bergantung pada sesi.
 */
final class PoskoAppController extends Controller
{
    public function __invoke(): View
    {
        return view('posko-app');
    }
}
