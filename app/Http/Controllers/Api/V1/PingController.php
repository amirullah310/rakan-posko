<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

/**
 * GET /api/v1/ping — PWA memakai ini untuk memastikan server benar-benar
 * terjangkau (navigator.onLine saja tidak cukup).
 */
final class PingController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()
            ->json(['ok' => true, 'server_time' => now()->toIso8601ZuluString()])
            ->header('Cache-Control', 'no-store');
    }
}
