<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman "akun yang sedang aktif". Dipakai saat pengguna yang sudah masuk
 * membuka halaman masuk lagi, dan sebagai pengganti halaman 403 polos.
 * Tujuannya agar pengguna selalu bisa keluar lalu masuk dengan akun lain,
 * tidak terjebak dilempar ke aplikasi petugas atau halaman "unauthorized".
 */
final class CurrentAccountController extends Controller
{
    public function __invoke(Request $request): Response
    {
        return self::render($request, forbidden: false);
    }

    /**
     * Dipanggil juga dari penangan exception (bootstrap/app.php) untuk 403.
     */
    public static function render(Request $request, bool $forbidden): Response
    {
        $user = $request->user();

        return Inertia::render('auth/current-account', [
            'forbidden' => $forbidden,
            'account' => $user === null ? null : [
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role->label(),
            ],
        ]);
    }
}
