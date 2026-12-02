<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\PoskoDetailResource;
use App\Http\Resources\PoskoReportResource;
use App\Http\Resources\StockMovementResource;
use App\Models\Pledge;
use App\Models\Posko;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

final class PoskoController extends Controller
{
    /** Riwayat yang ditampilkan untuk koordinator (PRD F5.3). */
    private const HISTORY_REPORTS = 10;

    private const HISTORY_STOCK = 20;

    /**
     * Detail posko (PRD F3.3). Publik untuk posko terverifikasi;
     * koordinator & petugas pemilik juga bisa melihat yang belum.
     */
    public function show(Request $request, Posko $posko): Response
    {
        Gate::authorize('view', $posko);

        $posko->load([
            'latestReport',
            'petugas',
            'needs' => fn (HasMany $query) => $query
                ->join('items', 'items.id', '=', 'posko_needs.item_id')
                ->orderBy('items.sort_order')
                ->select('posko_needs.*')
                ->with('item'),
        ]);

        $props = [
            'posko' => (new PoskoDetailResource($posko))->resolve($request),
            // tombol klaim: hanya posko terverifikasi & pengguna yang boleh mengklaim
            'canClaim' => $posko->isVerified() && ($request->user()?->can('create', Pledge::class) ?? false),
            'history' => null,
        ];

        if ($request->user()?->can('verify', $posko)) {
            $props['history'] = [
                'reports' => PoskoReportResource::collection(
                    $posko->reports()->latest('recorded_at')->limit(self::HISTORY_REPORTS)->get(),
                )->resolve($request),
                'stock' => StockMovementResource::collection(
                    $posko->stockMovements()->with('item')->latest('recorded_at')->limit(self::HISTORY_STOCK)->get(),
                )->resolve($request),
            ];
        }

        return Inertia::render('poskos/show', $props);
    }
}
