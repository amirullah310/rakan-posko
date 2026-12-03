<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Kembalikan data demo sebelum presentasi (PRD §18, §21).
 *
 * Beda dengan `migrate:fresh --seed`: akun demo dan token login-nya TIDAK
 * dihapus, sehingga HP petugas yang sudah login & memasang PWA tetap masuk.
 * Yang dikosongkan hanya data posko (laporan, stok, klaim, sinkronisasi)
 * dan akun yang dibuat saat uji coba (bukan akun @rakanposko.test).
 */
#[Signature('demo:reset {--force : Wajib bila APP_ENV=production}')]
#[Description('Kembalikan data demo (posko, laporan, stok, klaim) ke kondisi awal')]
final class ResetDemoCommand extends Command
{
    /** Akun dengan domain ini dibuat seeder dan dipertahankan. */
    public const DEMO_EMAIL_DOMAIN = '@rakanposko.test';

    /**
     * Urutan anak → induk. Tabel `items` tidak disentuh (katalog diperbarui seeder).
     */
    private const DOMAIN_TABLES = [
        'pledge_events',
        'pledges',
        'stock_movements',
        'posko_reports',
        'posko_needs',
        'sync_batches',
        'poskos',
    ];

    public function handle(): int
    {
        if ($this->laravel->environment('production') && ! $this->option('force')) {
            $this->error('APP_ENV=production: jalankan dengan --force bila yakin ingin mereset data demo.');

            return self::FAILURE;
        }

        $removedUsers = $this->clearData();

        // seeder mengisi ulang katalog (upsert), akun demo (upsert), posko demo, lalu hitung ulang
        $this->callSilently('db:seed', ['--class' => DatabaseSeeder::class, '--force' => true]);

        $this->info("Data demo dikembalikan. Akun uji coba dihapus: {$removedUsers}.");
        $this->line('Akun demo & login HP petugas tetap berlaku.');
        $this->line('Catatan: bila HP petugas masih punya data "menunggu sinyal" lama, kirim atau hapus dulu sebelum demo.');

        return self::SUCCESS;
    }

    /**
     * TRUNCATE (bukan DELETE) agar ID kembali dari 1 — tautan demo seperti
     * /poskos/1 tetap sama setiap kali reset. Pengecekan foreign key dimatikan
     * sementara karena TRUNCATE di MySQL menolak tabel yang dirujuk.
     */
    private function clearData(): int
    {
        Schema::disableForeignKeyConstraints();

        try {
            foreach (self::DOMAIN_TABLES as $table) {
                DB::table($table)->truncate();
            }

            $trialUsers = User::query()->where('email', 'not like', '%'.self::DEMO_EMAIL_DOMAIN);
            $ids = $trialUsers->pluck('id');

            DB::table('personal_access_tokens')
                ->where('tokenable_type', User::class)
                ->whereIn('tokenable_id', $ids)
                ->delete();
            DB::table('sessions')->whereIn('user_id', $ids)->delete();
            DB::table('passkeys')->whereIn('user_id', $ids)->delete();

            return User::query()->whereIn('id', $ids)->delete();
        } finally {
            Schema::enableForeignKeyConstraints();
        }
    }
}
