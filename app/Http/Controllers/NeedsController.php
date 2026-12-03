<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Requests\NeedsIndexRequest;
use App\Http\Resources\NeedRowResource;
use App\Models\Item;
use App\Models\Pledge;
use App\Services\NeedsQuery;
use Inertia\Inertia;
use Inertia\Response;

final class NeedsController extends Controller
{
    /** GET /kebutuhan — publik; tombol klaim butuh login (PRD F4.1, §14). */
    public function index(NeedsIndexRequest $request, NeedsQuery $needs): Response
    {
        $rows = $needs->rows($request->kabupaten(), $request->itemId(), $request->poskoId());

        return Inertia::render('needs/index', [
            'needs' => NeedRowResource::collection($rows)->resolve($request),
            'filters' => [
                'kabupaten' => $request->kabupaten(),
                'item' => $request->itemId(),
                'posko' => $request->poskoId(),
            ],
            'options' => [
                'kabupatens' => $needs->kabupatens(),
                'items' => Item::query()->orderBy('sort_order')->get(['id', 'code', 'name', 'unit']),
            ],
            'canClaim' => $request->user()?->can('create', Pledge::class) ?? false,
        ]);
    }
}
