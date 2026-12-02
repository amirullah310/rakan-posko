<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\ItemStandardResource;
use App\Models\Item;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman Tentang (PRD §5 F0): masalah, solusi, arti nama, dan standar
 * kebutuhan yang dipakai — diambil langsung dari katalog barang agar tidak
 * pernah berbeda dengan angka yang benar-benar dihitung.
 */
final class AboutController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $items = Item::query()->orderBy('sort_order')->orderBy('id')->get();

        return Inertia::render('about/index', [
            'items' => ItemStandardResource::collection($items)->resolve($request),
        ]);
    }
}
