<?php

declare(strict_types=1);

namespace App\Http\Requests\Api;

use App\Enums\PoskoStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class MapRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'kabupaten' => ['nullable', 'string', 'max:60'],
            // belum_terverifikasi tidak pernah tampil publik
            'status' => ['nullable', Rule::enum(PoskoStatus::class)->except([PoskoStatus::BelumTerverifikasi])],
        ];
    }

    public function kabupaten(): ?string
    {
        return $this->filled('kabupaten') ? $this->string('kabupaten')->toString() : null;
    }

    public function status(): ?PoskoStatus
    {
        return $this->filled('status') ? PoskoStatus::from($this->string('status')->toString()) : null;
    }
}
