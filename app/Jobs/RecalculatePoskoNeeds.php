<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\Posko;
use App\Services\PoskoNeedsRepository;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

/**
 * Hitung ulang kebutuhan satu posko setelah datanya berubah (laporan, stok, klaim).
 * Lokal/test memakai QUEUE_CONNECTION=sync sehingga langsung dijalankan.
 */
final class RecalculatePoskoNeeds implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(public readonly int $poskoId) {}

    /** Satu job per posko dalam antrean; job ganda untuk posko yang sama digabung. */
    public function uniqueId(): string
    {
        return (string) $this->poskoId;
    }

    public function handle(PoskoNeedsRepository $repository): void
    {
        $posko = Posko::find($this->poskoId);

        if ($posko !== null) {
            $repository->recalculate($posko);
        }
    }
}
