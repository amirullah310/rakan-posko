<?php

namespace App\Http\Middleware;

use App\Models\Pledge;
use App\Models\Posko;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $request->user(),
                // Hak akses untuk menampilkan menu; frontend tidak memeriksa role sendiri.
                'can' => [
                    'coordinate' => $request->user()?->can('coordinate') ?? false,
                    'claim' => $request->user()?->can('create', Pledge::class) ?? false,
                    'usePoskoApp' => $request->user()?->can('use-posko-app') ?? false,
                    'registerPosko' => $request->user()?->can('create', Posko::class) ?? false,
                ],
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
