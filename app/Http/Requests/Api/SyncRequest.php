<?php

declare(strict_types=1);

namespace App\Http\Requests\Api;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Validasi BENTUK batch sinkronisasi (PRD §13.4).
 *
 * Isi tiap record divalidasi satu per satu di SyncService, supaya satu data
 * yang salah ditolak sendiri ("rejected") tanpa menggagalkan data lain di
 * antrean HP petugas.
 */
final class SyncRequest extends FormRequest
{
    public const MAX_RECORDS = 100;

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
            'device_id' => ['required', 'string', 'max:64'],
            'client_sent_at' => ['nullable', 'date'],
            'reports' => ['present', 'array'],
            'reports.*' => ['array'],
            'reports.*.uuid' => ['required', 'uuid'],
            'stock_movements' => ['present', 'array'],
            'stock_movements.*' => ['array'],
            'stock_movements.*.uuid' => ['required', 'uuid'],
            'pledge_confirmations' => ['sometimes', 'array'],
            'pledge_confirmations.*' => ['array'],
            'pledge_confirmations.*.uuid' => ['required', 'uuid'],
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $total = count((array) $this->input('reports', []))
                    + count((array) $this->input('stock_movements', []))
                    + count((array) $this->input('pledge_confirmations', []));

                if ($total > self::MAX_RECORDS) {
                    $validator->errors()->add('reports', 'Maksimal '.self::MAX_RECORDS.' data per pengiriman.');
                }
            },
        ];
    }

    /**
     * Batch untuk SyncService. Record diambil utuh dari input (bukan validated(),
     * yang hanya menyisakan uuid) karena isinya divalidasi per record di service.
     *
     * @return array{device_id: string, client_sent_at: string|null, reports: list<array<string, mixed>>, stock_movements: list<array<string, mixed>>, pledge_confirmations: list<array<string, mixed>>}
     */
    public function payload(): array
    {
        return [
            'device_id' => $this->string('device_id')->toString(),
            'client_sent_at' => $this->filled('client_sent_at') ? $this->string('client_sent_at')->toString() : null,
            'reports' => $this->records('reports'),
            'stock_movements' => $this->records('stock_movements'),
            'pledge_confirmations' => $this->records('pledge_confirmations'),
        ];
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function records(string $key): array
    {
        /** @var array<array-key, array<string, mixed>> $records */
        $records = (array) $this->input($key, []);

        return array_values($records);
    }

    public function messages(): array
    {
        return [
            '*.*.uuid.uuid' => 'Format UUID tidak valid.',
        ];
    }
}
