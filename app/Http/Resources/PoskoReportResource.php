<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\PoskoReport;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin PoskoReport
 */
final class PoskoReportResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'dewasa' => $this->dewasa,
            'anak' => $this->anak,
            'balita' => $this->balita,
            'bayi' => $this->bayi,
            'ibu_hamil' => $this->ibu_hamil,
            'lansia' => $this->lansia,
            'disabilitas' => $this->disabilitas,
            'total' => $this->total(),
            'note' => $this->note,
            'recorded_at' => $this->recorded_at->toIso8601ZuluString(),
        ];
    }
}
