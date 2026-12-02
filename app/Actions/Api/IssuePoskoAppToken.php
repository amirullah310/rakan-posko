<?php

declare(strict_types=1);

namespace App\Actions\Api;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\NewAccessToken;

/**
 * Login PWA petugas: cek email + password, pastikan peran boleh memakai PWA,
 * lalu buat token Sanctum ber-ability "posko-app" yang berlaku 30 hari (PRD §13.1).
 */
final class IssuePoskoAppToken
{
    public const ABILITY = 'posko-app';

    public const EXPIRES_IN_DAYS = 30;

    /**
     * @return array{user: User, token: NewAccessToken, expires_at: CarbonImmutable}
     *
     * @throws ValidationException jika email/password salah (HTTP 422)
     * @throws AuthorizationException jika peran bukan petugas/koordinator (HTTP 403)
     */
    public function handle(string $email, string $password, string $deviceName): array
    {
        $user = User::where('email', $email)->first();

        if ($user === null || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => 'Email atau kata sandi salah.',
            ]);
        }

        if (Gate::forUser($user)->denies('use-posko-app')) {
            throw new AuthorizationException('Aplikasi posko hanya untuk petugas posko dan koordinator.');
        }

        $expiresAt = CarbonImmutable::now()->addDays(self::EXPIRES_IN_DAYS);
        $token = $user->createToken($deviceName, [self::ABILITY], $expiresAt);

        return ['user' => $user, 'token' => $token, 'expires_at' => $expiresAt];
    }
}
