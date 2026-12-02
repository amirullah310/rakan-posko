<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Concerns\ProfileValidationRules;
use App\Enums\RefugeeCategory;
use App\Models\Posko;
use App\Services\SyncService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

/**
 * Form "Daftarkan Posko" (PRD §5 F0). Komposisi awal pengungsi disimpan sebagai
 * laporan pertama, sehingga kebutuhan langsung terhitung saat posko diverifikasi.
 */
final class StorePoskoRequest extends FormRequest
{
    use ProfileValidationRules;

    /** Batas kotak wilayah Indonesia; titik di luar ini hampir pasti salah ketuk. */
    public const LAT_MIN = -11.0;

    public const LAT_MAX = 6.5;

    public const LNG_MIN = 94.0;

    public const LNG_MAX = 141.5;

    public function authorize(): bool
    {
        return $this->user()?->can('create', Posko::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $max = SyncService::MAX_PER_CATEGORY;
        $counts = [];

        foreach (self::countKeys() as $key) {
            $counts[$key] = ['required', 'integer', 'min:0', "max:{$max}"];
        }

        return [
            'name' => ['required', 'string', 'max:255'],
            'kabupaten' => ['required', 'string', 'max:60'],
            'kecamatan' => ['required', 'string', 'max:60'],
            'gampong' => ['required', 'string', 'max:80'],
            'address_note' => ['nullable', 'string', 'max:255'],
            'lat' => ['required', 'numeric', 'between:'.self::LAT_MIN.','.self::LAT_MAX],
            'lng' => ['required', 'numeric', 'between:'.self::LNG_MIN.','.self::LNG_MAX],
            // koordinator harus bisa menghubungi pengaju sebelum memverifikasi
            'phone' => $this->phoneRules(required: blank($this->user()?->phone)),
            ...$counts,
        ];
    }

    /**
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $total = array_sum(array_map(
                    fn (string $key): int => $this->integer($key),
                    RefugeeCategory::values(),
                ));

                if ($total < 1) {
                    $validator->errors()->add('dewasa', 'Isi jumlah pengungsi minimal 1 orang.');
                } elseif ($this->integer('disabilitas') > $total) {
                    $validator->errors()->add('disabilitas', 'Jumlah disabilitas tidak boleh melebihi total pengungsi.');
                }
            },
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'nama posko',
            'gampong' => 'gampong/desa',
            'address_note' => 'patokan lokasi',
            'phone' => 'nomor HP',
            'ibu_hamil' => 'ibu hamil',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'lat.required' => 'Pilih titik lokasi posko di peta.',
            'lng.required' => 'Pilih titik lokasi posko di peta.',
            'lat.between' => 'Titik lokasi harus berada di wilayah Indonesia.',
            'lng.between' => 'Titik lokasi harus berada di wilayah Indonesia.',
            'phone.regex' => 'Nomor HP tidak valid. Contoh: 081234567890.',
        ];
    }

    /**
     * @return array{name: string, kabupaten: string, kecamatan: string, gampong: string, address_note: ?string, lat: float, lng: float}
     */
    public function location(): array
    {
        return [
            'name' => $this->string('name')->trim()->toString(),
            'kabupaten' => $this->string('kabupaten')->trim()->toString(),
            'kecamatan' => $this->string('kecamatan')->trim()->toString(),
            'gampong' => $this->string('gampong')->trim()->toString(),
            'address_note' => $this->filled('address_note') ? $this->string('address_note')->trim()->toString() : null,
            'lat' => round($this->float('lat'), 7),
            'lng' => round($this->float('lng'), 7),
        ];
    }

    /**
     * @return array<string, int>
     */
    public function refugeeCounts(): array
    {
        $counts = [];

        foreach (self::countKeys() as $key) {
            $counts[$key] = $this->integer($key);
        }

        return $counts;
    }

    public function phone(): ?string
    {
        return $this->filled('phone') ? $this->string('phone')->trim()->toString() : null;
    }

    /**
     * @return list<string>
     */
    private static function countKeys(): array
    {
        return [...RefugeeCategory::values(), 'disabilitas'];
    }
}
