<?php

declare(strict_types=1);

namespace App\Http\Resources;

use App\Models\Pledge;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bantuan yang sedang menuju posko, untuk layar "Bantuan Masuk" di PWA (PRD §13.3).
 *
 * @mixin Pledge
 */
final class IncomingPledgeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'uuid' => $this->uuid,
            'item_id' => $this->item_id,
            'qty' => $this->qty,
            'status' => $this->status->value,
            'volunteer_name' => $this->volunteer->name,
            'eta' => $this->eta?->toIso8601ZuluString(),
        ];
    }
}
