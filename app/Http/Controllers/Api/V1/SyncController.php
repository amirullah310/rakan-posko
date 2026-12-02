<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\SyncRequest;
use App\Http\Resources\PoskoSummaryResource;
use App\Models\User;
use App\Services\SyncService;
use Illuminate\Http\JsonResponse;

/**
 * POST /api/v1/sync — terima antrean data dari PWA (PRD §13.4).
 */
final class SyncController extends Controller
{
    public function __invoke(SyncRequest $request, SyncService $sync): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $result = $sync->process($user, $request->payload());
        $posko = $user->posko()->first();

        return response()->json([
            'server_time' => now()->toIso8601ZuluString(),
            'accepted' => $result->accepted,
            'duplicates' => $result->duplicates,
            'rejected' => $result->rejected,
            'posko' => $posko === null ? null : new PoskoSummaryResource($posko),
        ]);
    }
}
