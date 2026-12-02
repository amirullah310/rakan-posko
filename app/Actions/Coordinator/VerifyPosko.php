<?php

declare(strict_types=1);

namespace App\Actions\Coordinator;

use App\Models\Posko;
use App\Services\PoskoNeedsRepository;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Koordinator memverifikasi atau menolak posko baru (PRD F5.2).
 * Hanya posko yang masih menunggu yang bisa diproses. Penolakan adalah hapus
 * lunak (`rejected_at`): data tetap ada untuk jejak audit.
 */
final class VerifyPosko
{
    public function __construct(private readonly PoskoNeedsRepository $needs) {}

    public function verify(Posko $posko, ?CarbonImmutable $now = null): void
    {
        $this->ensurePending($posko);

        DB::transaction(function () use ($posko, $now): void {
            $posko->forceFill(['verified_at' => $now ?? CarbonImmutable::now()])->save();

            // status berubah dari "belum terverifikasi" menjadi status hasil hitung
            $this->needs->recalculate($posko, $now);
        });
    }

    public function reject(Posko $posko, ?CarbonImmutable $now = null): void
    {
        $this->ensurePending($posko);

        $posko->forceFill(['rejected_at' => $now ?? CarbonImmutable::now()])->save();
    }

    private function ensurePending(Posko $posko): void
    {
        if ($posko->verified_at !== null || $posko->rejected_at !== null) {
            throw ValidationException::withMessages([
                'posko' => 'Posko ini sudah diverifikasi atau ditolak sebelumnya.',
            ]);
        }
    }
}
