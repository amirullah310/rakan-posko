<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Http\Resources\MapPoskoResource;
use App\Http\Resources\NeedRowResource;
use App\Models\Pledge;
use App\Models\Posko;
use App\Services\CoordinatorDashboard;
use App\Services\MapQuery;
use App\Services\NeedsQuery;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman depan publik: cerita produk + data nyata dari cache kebutuhan
 * (ringkasan wilayah, posko paling mendesak, barang yang paling dibutuhkan).
 * Hanya membaca hasil hitungan yang sudah disimpan, tidak menghitung ulang.
 */
final class LandingController extends Controller
{
    /** Jumlah kartu kebutuhan mendesak di halaman depan. */
    private const URGENT_NEEDS = 6;

    public function __invoke(
        Request $request,
        MapQuery $map,
        NeedsQuery $needs,
        CoordinatorDashboard $dashboard,
    ): Response {
        $poskos = $map->poskos();
        $summary = $dashboard->summary();

        return Inertia::render('landing/index', [
            'stats' => [
                'poskos' => $summary['poskos'],
                'refugees' => $summary['refugees'],
                // kelompok rentan yang kebutuhannya dihitung khusus
                'vulnerable' => $summary['refugees_by_category']['bayi']
                    + $summary['refugees_by_category']['balita']
                    + $summary['refugees_by_category']['ibu_hamil']
                    + $summary['refugees_by_category']['lansia'],
                'red' => $summary['red'],
                'active_pledges' => $summary['active_pledges'],
                'received_last_24h' => $summary['received_last_24h'],
            ],
            'poskos' => MapPoskoResource::collection($poskos)->resolve($request),
            'urgent' => NeedRowResource::collection(
                $needs->rows()->take(self::URGENT_NEEDS),
            )->resolve($request),
            'canRegisterPosko' => $request->user()?->can('create', Posko::class) ?? true,
            'canClaim' => $request->user()?->can('create', Pledge::class) ?? false,
        ]);
    }
}
