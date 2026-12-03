<?php

namespace App\Providers;

use App\Enums\UserRole;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();
        $this->configureAuthorization();
        $this->configureRateLimiting();
    }

    /**
     * Gate untuk aturan peran yang tidak terikat pada satu model.
     * Aturan per model ada di app/Policies.
     */
    protected function configureAuthorization(): void
    {
        // PWA petugas hanya untuk petugas posko dan koordinator (PRD §13.1)
        Gate::define('use-posko-app', fn (User $user): bool => in_array(
            $user->role,
            [UserRole::Petugas, UserRole::Koordinator],
            true,
        ));

        Gate::define('coordinate', fn (User $user): bool => $user->role === UserRole::Koordinator);

        // Hapus akun sendiri hanya jika belum punya jejak data. Laporan, stok,
        // dan klaim bersifat append-only dan menyimpan siapa pencatatnya.
        Gate::define('delete-account', fn (User $user): bool => $user->role !== UserRole::Koordinator
            && ! $user->hasActivityHistory());
    }

    /**
     * Batas jumlah request (PRD §13, §19).
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('api-token', fn (Request $request): Limit => Limit::perMinute(5)
            ->by(Str::lower((string) $request->input('email')).'|'.$request->ip()));

        RateLimiter::for('sync', fn (Request $request): Limit => Limit::perMinute(60)
            ->by((string) ($request->user()->id ?? $request->ip())));

        RateLimiter::for('map', fn (Request $request): Limit => Limit::perMinute(120)
            ->by((string) $request->ip()));
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
