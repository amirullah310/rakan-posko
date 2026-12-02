<?php

declare(strict_types=1);

namespace App\Http\Controllers\Coordinator;

use App\Http\Controllers\Controller;
use App\Http\Resources\CoordinatorPoskoResource;
use App\Services\CoordinatorDashboard;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** GET /koordinator — ringkasan wilayah + posko kritis (PRD F5.1). */
final class DashboardController extends Controller
{
    public function __invoke(Request $request, CoordinatorDashboard $dashboard): Response
    {
        return Inertia::render('coordinator/dashboard', [
            'summary' => $dashboard->summary(),
            'critical' => CoordinatorPoskoResource::collection($dashboard->criticalPoskos())->resolve($request),
        ]);
    }
}
