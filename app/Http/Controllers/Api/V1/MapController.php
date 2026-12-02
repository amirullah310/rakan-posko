<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\MapRequest;
use App\Http\Resources\MapPoskoResource;
use App\Services\MapQuery;
use Illuminate\Http\JsonResponse;

/**
 * GET /api/v1/map/poskos — data peta publik, di-polling tiap 10 detik (PRD §13.6).
 */
final class MapController extends Controller
{
    public function __invoke(MapRequest $request, MapQuery $map): JsonResponse
    {
        $poskos = $map->poskos($request->kabupaten(), $request->status());

        return response()
            ->json([
                'generated_at' => now()->toIso8601ZuluString(),
                'summary' => $map->summary($poskos),
                'data' => MapPoskoResource::collection($poskos),
            ])
            ->header('Cache-Control', 'public, max-age=5');
    }
}
