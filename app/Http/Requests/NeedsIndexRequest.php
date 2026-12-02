<?php

declare(strict_types=1);

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

/** Filter halaman /kebutuhan (PRD F4.1 AC2). */
final class NeedsIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'kabupaten' => ['nullable', 'string', 'max:60'],
            'item' => ['nullable', 'integer', 'min:1'],
            'posko' => ['nullable', 'integer', 'min:1'],
        ];
    }

    public function kabupaten(): ?string
    {
        return $this->filled('kabupaten') ? $this->string('kabupaten')->toString() : null;
    }

    public function itemId(): ?int
    {
        return $this->filled('item') ? $this->integer('item') : null;
    }

    public function poskoId(): ?int
    {
        return $this->filled('posko') ? $this->integer('posko') : null;
    }
}
