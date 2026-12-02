<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('poskos', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120);
            $table->string('kabupaten', 60);
            $table->string('kecamatan', 60);
            $table->string('gampong', 80);
            $table->string('address_note')->nullable();
            $table->decimal('lat', 10, 7);
            $table->decimal('lng', 10, 7);
            $table->foreignId('petugas_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->timestamp('rejected_at')->nullable();
            $table->timestamp('last_report_at')->nullable();

            // Kolom cache hasil NeedCalculator (PRD §10.2)
            $table->string('status', 30)->default('belum_terverifikasi');
            $table->string('status_reason')->nullable();
            $table->unsignedInteger('needs_score')->default(0);
            $table->unsignedInteger('total_refugees')->default(0);
            $table->timestamp('needs_updated_at')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('verified_at');
            $table->index(['kabupaten', 'kecamatan']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('poskos');
    }
};
