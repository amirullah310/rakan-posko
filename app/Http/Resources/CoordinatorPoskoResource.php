<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Posko;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Baris posko di halaman koordinator (tabel posko kritis & daftar verifikasi).
 * Berisi kontak petugas — hanya dipakai di rute koordinator (PRD §19).
 *
 * @mixin Posko
 */
final class CoordinatorPoskoResource extends JsonResource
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
            'status' => $this->status->value,
            'status_reason' => $this->status_reason,
            'total_refugees' => $this->total_refugees,
            'last_report_at' => $this->last_report_at?->toIso8601ZuluString(),
            'created_at' => $this->created_at?->toIso8601ZuluString(),
            'petugas' => $this->petugas
                ? ['name' => $this->petugas->name, 'phone' => $this->petugas->phone, 'email' => $this->petugas->email]
                : null,
        ];
    }
}
