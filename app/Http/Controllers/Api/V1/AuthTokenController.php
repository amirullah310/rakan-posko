<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\V1;

use App\Actions\Api\IssuePoskoAppToken;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\IssueTokenRequest;
use App\Http\Resources\PoskoSummaryResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Laravel\Sanctum\PersonalAccessToken;

final class AuthTokenController extends Controller
{
    /**
     * POST /api/v1/auth/token — login PWA (PRD §13.1).
     */
    public function store(IssueTokenRequest $request, IssuePoskoAppToken $issue): JsonResponse
    {
        ['user' => $user, 'token' => $token, 'expires_at' => $expiresAt] = $issue->handle(
            $request->string('email')->toString(),
            $request->string('password')->toString(),
            $request->string('device_name')->toString(),
        );

        $posko = $user->posko;

        return response()->json([
            'token' => $token->plainTextToken,
            'expires_at' => $expiresAt->toIso8601ZuluString(),
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'role' => $user->role->value,
            ],
            'posko' => $posko === null ? null : new PoskoSummaryResource($posko),
        ]);
    }

    /**
     * DELETE /api/v1/auth/token — logout PWA: cabut token yang sedang dipakai.
     */
    public function destroy(Request $request): Response
    {
        $token = $request->user()?->currentAccessToken();

        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        return response()->noContent();
    }
}
