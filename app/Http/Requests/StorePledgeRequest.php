<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Models\Pledge;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Form klaim bantuan (PRD F4.2 AC1). Batas "qty ≤ kurang" dicek ulang di
 * PledgeService di dalam transaksi, karena nilainya bisa berubah sampai
 * detik terakhir.
 */
final class StorePledgeRequest extends FormRequest
{
    public const MAX_QTY = 100_000;

    public function authorize(): bool
    {
        return $this->user()?->can('create', Pledge::class) ?? false;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'posko_id' => ['required', 'integer', 'exists:poskos,id'],
            'item_id' => ['required', 'integer', 'exists:items,id'],
            'qty' => ['required', 'numeric', 'min:1', 'max:'.self::MAX_QTY, 'decimal:0,1'],
            'eta' => ['nullable', 'date', 'after_or_equal:now'],
            'note' => ['nullable', 'string', 'max:255'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'qty' => 'jumlah',
            'eta' => 'perkiraan tiba',
            'note' => 'catatan',
        ];
    }

    public function eta(): ?CarbonImmutable
    {
        return $this->filled('eta') ? CarbonImmutable::parse($this->string('eta')->toString()) : null;
    }

    public function note(): ?string
    {
        return $this->filled('note') ? $this->string('note')->trim()->toString() : null;
    }
}
