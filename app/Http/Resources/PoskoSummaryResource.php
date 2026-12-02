<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Posko;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Ringkasan posko untuk PWA petugas (login, bootstrap, respons sync).
 *
 * @mixin Posko
 */
final class PoskoSummaryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'kabupaten' => $this->kabupaten,
            'kecamatan' => $this->kecamatan,
            'gampong' => $this->gampong,
            'verified' => $this->isVerified(),
            'status' => $this->status->value,
            'status_reason' => $this->status_reason,
            'total_refugees' => $this->total_refugees,
            'last_report_at' => $this->last_report_at?->toIso8601ZuluString(),
            'needs_updated_at' => $this->needs_updated_at?->toIso8601ZuluString(),
        ];
    }
}
