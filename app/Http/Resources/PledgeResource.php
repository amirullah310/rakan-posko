<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Enums\PledgeStatus;
use App\Models\Pledge;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Klaim bantuan untuk halaman web (PRD F4.3 AC4).
 * `allowed_transitions` hanya berisi aksi yang BOLEH dilakukan pengguna
 * saat ini, sehingga UI cukup menampilkan tombol dari daftar ini.
 *
 * @mixin Pledge
 */
final class PledgeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $request->user();

        return [
            'id' => $this->id,
            'uuid' => $this->uuid,
            'status' => $this->status->value,
            'qty' => $this->qty,
            'received_qty' => $this->received_qty,
            'eta' => $this->eta?->toIso8601ZuluString(),
            'note' => $this->note,
            'created_at' => $this->created_at?->toIso8601ZuluString(),
            'shipped_at' => $this->shipped_at?->toIso8601ZuluString(),
            'received_at' => $this->received_at?->toIso8601ZuluString(),
            'cancelled_at' => $this->cancelled_at?->toIso8601ZuluString(),
            'cancel_reason' => $this->cancel_reason,
            'item' => [
                'id' => $this->item->id,
                'code' => $this->item->code,
                'name' => $this->item->name,
                'unit' => $this->item->unit,
            ],
            'posko' => [
                'id' => $this->posko->id,
                'name' => $this->posko->name,
                'kecamatan' => $this->posko->kecamatan,
                'kabupaten' => $this->posko->kabupaten,
            ],
            'volunteer_name' => $this->whenLoaded('volunteer', fn () => $this->volunteer->name),
            'allowed_transitions' => array_values(array_map(
                fn (PledgeStatus $status): string => $status->value,
                array_filter(
                    $this->status->allowedTransitions(),
                    fn (PledgeStatus $status): bool => $user !== null
                        && $status->requiredAbility() !== null
                        && $user->can($status->requiredAbility(), $this->resource),
                ),
            )),
        ];
    }
}
