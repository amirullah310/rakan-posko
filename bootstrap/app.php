<?php

use App\Http\Controllers\CurrentAccountController;
use App\Http\Middleware\HandleAppearance;
use App\Http\Middleware\HandleInertiaRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Laravel\Sanctum\Http\Middleware\CheckAbilities;
use Laravel\Sanctum\Http\Middleware\CheckForAnyAbility;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->encryptCookies(except: ['appearance', 'sidebar_state']);

        // Cek ability token Sanctum (token PWA memiliki ability "posko-app")
        $middleware->alias([
            'abilities' => CheckAbilities::class,
            'ability' => CheckForAnyAbility::class,
        ]);

        // Pengguna yang sudah masuk lalu membuka /login tidak langsung dilempar
        // ke beranda perannya (petugas → aplikasi posko), tetapi ke halaman akun
        // aktif yang menawarkan "keluar dan masuk dengan akun lain".
        $middleware->redirectUsersTo(fn (): string => route('account.current'));

        $middleware->web(append: [
            HandleAppearance::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // 403 di halaman web: tampilkan halaman berbahasa Indonesia yang menyebut
        // akun aktif + tombol ganti akun, bukan "This action is unauthorized."
        $exceptions->respond(function (Response $response, Throwable $e, Request $request): Response {
            if ($response->getStatusCode() !== 403 || $response instanceof JsonResponse || $request->is('api/*')) {
                return $response;
            }

            return CurrentAccountController::render($request, forbidden: true)
                ->toResponse($request)
                ->setStatusCode(403);
        });
    })->create();
