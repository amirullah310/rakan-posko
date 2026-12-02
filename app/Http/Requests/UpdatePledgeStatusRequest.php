<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Enums\PledgeStatus;
use App\Models\Pledge;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Ubah status klaim: dikirim / diterima / batal (PRD F4.3).
 * Otorisasi mengikuti status tujuan (PledgeStatus::requiredAbility);
 * validitas transisi dicek PledgeService.
 */
final class UpdatePledgeStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        $status = $this->targetStatus();
        $pledge = $this->route('pledge');

        $ability = $status?->requiredAbility();

        // Status tidak dikenal / tidak bisa dituju (diklaim) → biarkan rules() menjawab 422.
        if ($ability === null) {
            return true;
        }

        return $pledge instanceof Pledge
            && ($this->user()?->can($ability, $pledge) ?? false);
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::enum(PledgeStatus::class)->except([PledgeStatus::Diklaim])],
            'received_qty' => ['nullable', 'numeric', 'min:0', 'max:'.StorePledgeRequest::MAX_QTY, 'prohibited_unless:status,diterima'],
        ];
    }

    public function targetStatus(): ?PledgeStatus
    {
        return PledgeStatus::tryFrom($this->string('status')->toString());
    }

    public function receivedQty(): ?float
    {
        return $this->filled('received_qty') ? (float) $this->input('received_qty') : null;
    }
}
