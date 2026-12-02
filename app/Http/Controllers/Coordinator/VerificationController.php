<?php

declare(strict_types=1);

namespace App\Http\Controllers\Coordinator;

use App\Actions\Coordinator\VerifyPosko;
use App\Http\Controllers\Controller;
use App\Http\Resources\CoordinatorPoskoResource;
use App\Models\Posko;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/** Verifikasi posko baru (PRD F5.2). */
final class VerificationController extends Controller
{
    public function __construct(private readonly VerifyPosko $action) {}

    /** GET /koordinator/verifikasi — posko yang menunggu, terlama di atas. */
    public function index(Request $request): Response
    {
        $pending = Posko::query()
            ->pendingVerification()
            ->with('petugas')
            ->oldest()
            ->get();

        return Inertia::render('coordinator/verification', [
            'pending' => CoordinatorPoskoResource::collection($pending)->resolve($request),
        ]);
    }

    /** PATCH /koordinator/poskos/{posko}/verify */
    public function verify(Posko $posko): RedirectResponse
    {
        Gate::authorize('verify', $posko);
        $this->action->verify($posko);

        Inertia::flash('toast', ['type' => 'success', 'message' => "{$posko->name} terverifikasi dan tampil di peta."]);

        return back();
    }

    /** PATCH /koordinator/poskos/{posko}/reject */
    public function reject(Posko $posko): RedirectResponse
    {
        Gate::authorize('verify', $posko);
        $this->action->reject($posko);

        Inertia::flash('toast', ['type' => 'info', 'message' => "{$posko->name} ditolak."]);

        return back();
    }
}
