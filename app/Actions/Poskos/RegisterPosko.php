<?php

declare(strict_types=1);

namespace App\Actions\Poskos;

use App\Enums\UserRole;
use App\Models\Posko;
use App\Models\PoskoReport;
use App\Models\User;
use App\Services\PoskoNeedsRepository;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * "Daftarkan Posko" (PRD §5 F0): relawan mengajukan posko dan menjadi petugasnya.
 * Posko tetap "belum terverifikasi" (tidak tampil publik) sampai koordinator
 * memverifikasi. Semua langkah dalam satu transaksi: tidak ada posko tanpa petugas.
 */
final class RegisterPosko
{
    public function __construct(private readonly PoskoNeedsRepository $needs) {}

    /**
     * @param  array{name: string, kabupaten: string, kecamatan: string, gampong: string, address_note: ?string, lat: float, lng: float}  $location
     * @param  array<string, int>  $refugees  komposisi awal per kategori + disabilitas
     */
    public function handle(User $user, array $location, array $refugees, ?string $phone, ?CarbonImmutable $now = null): Posko
    {
        $now ??= CarbonImmutable::now();

        return DB::transaction(function () use ($user, $location, $refugees, $phone, $now): Posko {
            $posko = Posko::create([...$location, 'petugas_id' => $user->id]);

            // laporan pertama = jumlah awal pengungsi (append-only seperti laporan dari PWA)
            PoskoReport::create([
                ...$refugees,
                'uuid' => (string) Str::uuid(),
                'posko_id' => $posko->id,
                'reported_by' => $user->id,
                'note' => 'Jumlah awal saat pendaftaran posko',
                'recorded_at' => $now,
                'synced_at' => $now,
            ]);

            $user->forceFill([
                'role' => UserRole::Petugas,
                'phone' => $phone ?? $user->phone,
            ])->save();

            // status tetap "belum terverifikasi"; angka kebutuhan sudah siap
            $this->needs->recalculate($posko, $now);

            return $posko;
        });
    }
}
