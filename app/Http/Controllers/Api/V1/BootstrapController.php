<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\PoskoAppBootstrap;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET /api/v1/bootstrap — salinan data untuk PWA offline (PRD §13.3).
 */
final class BootstrapController extends Controller
{
    public function __invoke(Request $request, PoskoAppBootstrap $bootstrap): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json($bootstrap->for($user));
    }
}
