<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\PoskoDetailResource;
use App\Models\Posko;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

final class PoskoController extends Controller
{
    /**
     * Detail posko (PRD F3.3). Publik untuk posko terverifikasi;
     * koordinator & petugas pemilik juga bisa melihat yang belum.
     */
    public function show(Posko $posko): Response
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

        return Inertia::render('poskos/show', [
            'posko' => (new PoskoDetailResource($posko))->resolve(),
        ]);
    }
}
