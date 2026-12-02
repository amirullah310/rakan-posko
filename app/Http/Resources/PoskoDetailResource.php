<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Posko;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Detail posko untuk halaman /poskos/{posko} (PRD F3.3).
 * Kontak petugas hanya untuk pengguna yang boleh memverifikasi (koordinator).
 *
 * @mixin Posko
 */
final class PoskoDetailResource extends JsonResource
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
            'address_note' => $this->address_note,
            'lat' => $this->lat,
            'lng' => $this->lng,
            'verified' => $this->isVerified(),
            'status' => $this->status->value,
            'status_reason' => $this->status_reason,
            'total_refugees' => $this->total_refugees,
            'last_report_at' => $this->last_report_at?->toIso8601ZuluString(),
            'needs_score' => $this->needs_score,
            'needs_updated_at' => $this->needs_updated_at?->toIso8601ZuluString(),
            // resolve() agar tidak dibungkus "data" saat dikirim sebagai prop Inertia
            'latest_report' => $this->whenLoaded(
                'latestReport',
                fn () => $this->latestReport ? (new PoskoReportResource($this->latestReport))->resolve($request) : null,
            ),
            'needs' => $this->whenLoaded(
                'needs',
                fn () => PoskoNeedResource::collection($this->needs)->resolve($request),
            ),
            'petugas' => $this->when(
                $request->user()?->can('verify', $this->resource) ?? false,
                fn () => $this->petugas ? ['name' => $this->petugas->name, 'phone' => $this->petugas->phone] : null,
            ),
        ];
    }
}
