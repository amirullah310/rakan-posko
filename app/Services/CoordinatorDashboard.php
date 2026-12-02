<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\PledgeStatus;
use App\Enums\PoskoStatus;
use App\Enums\RefugeeCategory;
use App\Models\Pledge;
use App\Models\Posko;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Collection;

/**
 * Angka ringkasan untuk dashboard koordinator (PRD F5.1).
 * Membaca kolom cache di `poskos` + laporan terkini, tanpa menghitung ulang.
 */
final class CoordinatorDashboard
{
    /**
     * @return array{
     *     poskos: int,
     *     pending_verification: int,
     *     refugees: int,
     *     refugees_by_category: array<string, int>,
     *     red: int,
     *     stale: int,
     *     active_pledges: int,
     *     received_last_24h: int,
     * }
     */
    public function summary(?CarbonImmutable $now = null): array
    {
        $now ??= CarbonImmutable::now();

        $poskos = Posko::query()->verified()->with('latestReport')->get();

        return [
            'poskos' => $poskos->count(),
            'pending_verification' => Posko::query()->pendingVerification()->count(),
            'refugees' => (int) $poskos->sum('total_refugees'),
            'refugees_by_category' => $this->refugeesByCategory($poskos),
            'red' => $poskos->where('status', PoskoStatus::Merah)->count(),
            'stale' => $poskos->where('status', PoskoStatus::TidakMelapor)->count(),
            'active_pledges' => Pledge::query()->active()->count(),
            'received_last_24h' => Pledge::query()
                ->where('status', PledgeStatus::Diterima->value)
                ->where('received_at', '>=', $now->subDay())
                ->count(),
        ];
    }

    /**
     * Posko kritis: merah + tidak melapor, paling mendesak di atas (PRD F5.1 AC2).
     *
     * @return Collection<int, Posko>
     */
    public function criticalPoskos(): Collection
    {
        return Posko::query()
            ->verified()
            ->whereIn('status', [PoskoStatus::Merah->value, PoskoStatus::TidakMelapor->value])
            ->with('petugas')
            ->get()
            ->sortBy([
                fn (Posko $a, Posko $b): int => $a->status->sortOrder() <=> $b->status->sortOrder(),
                fn (Posko $a, Posko $b): int => $b->needs_score <=> $a->needs_score,
            ])
            ->values();
    }

    /**
     * Jumlah pengungsi per kategori dari laporan terkini tiap posko.
     *
     * @param  Collection<int, Posko>  $poskos
     * @return array<string, int>
     */
    private function refugeesByCategory(Collection $poskos): array
    {
        $totals = [];

        foreach (RefugeeCategory::cases() as $category) {
            $totals[$category->value] = (int) $poskos->sum(
                fn (Posko $posko): int => (int) ($posko->latestReport->{$category->value} ?? 0),
            );
        }

        $totals['disabilitas'] = (int) $poskos->sum(
            fn (Posko $posko): int => $posko->latestReport->disabilitas ?? 0,
        );

        return $totals;
    }
}
