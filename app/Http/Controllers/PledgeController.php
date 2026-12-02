<?php

declare(strict_types=1);

namespace App\Http\Controllers;

use App\Enums\PledgeStatus;
use App\Http\Requests\StorePledgeRequest;
use App\Http\Requests\UpdatePledgeStatusRequest;
use App\Http\Resources\PledgeResource;
use App\Models\Item;
use App\Models\Pledge;
use App\Models\Posko;
use App\Models\User;
use App\Services\PledgeService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Klaim bantuan relawan (PRD F4.2–F4.4, rute §14).
 */
final class PledgeController extends Controller
{
    /** Maksimal klaim yang ditampilkan di "Klaim saya". */
    private const INDEX_LIMIT = 50;

    public function __construct(private readonly PledgeService $pledges) {}

    /** GET /relawan/klaim — klaim milik pengguna, yang masih berjalan di atas. */
    public function index(Request $request): Response
    {
        /** @var User $user */
        $user = $request->user();

        $pledges = $user->pledges()
            ->with(['item', 'posko'])
            ->orderByRaw('CASE WHEN status IN (?, ?) THEN 0 ELSE 1 END', PledgeStatus::activeValues())
            ->latest('id')
            ->limit(self::INDEX_LIMIT)
            ->get();

        return Inertia::render('pledges/index', [
            'pledges' => PledgeResource::collection($pledges)->resolve($request),
        ]);
    }

    /** POST /pledges — klaim baru. */
    public function store(StorePledgeRequest $request): RedirectResponse
    {
        /** @var User $user */
        $user = $request->user();

        $pledge = $this->pledges->claim(
            volunteer: $user,
            posko: Posko::findOrFail($request->integer('posko_id')),
            item: Item::findOrFail($request->integer('item_id')),
            qty: $request->float('qty'),
            eta: $request->eta(),
            note: $request->note(),
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Terima kasih! Klaim {$pledge->item->name} untuk {$pledge->posko->name} tercatat.",
        ]);

        return to_route('pledges.index');
    }

    /** PATCH /pledges/{pledge}/status — tandai dikirim / diterima / batal. */
    public function updateStatus(UpdatePledgeStatusRequest $request, Pledge $pledge): RedirectResponse
    {
        /** @var PledgeStatus $status */
        $status = $request->targetStatus();

        $this->pledges->transition($pledge, $status, $request->user(), receivedQty: $request->receivedQty());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => match ($status) {
                PledgeStatus::Dikirim => 'Klaim ditandai sedang dikirim.',
                PledgeStatus::Diterima => 'Bantuan dikonfirmasi diterima. Stok posko bertambah.',
                PledgeStatus::Batal => 'Klaim dibatalkan.',
                PledgeStatus::Diklaim => 'Status diperbarui.',
            },
        ]);

        return back();
    }
}
