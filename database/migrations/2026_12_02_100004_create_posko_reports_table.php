<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Append-only: tidak ada update/delete. Koreksi = laporan baru (PRD §10.4).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('posko_reports', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('posko_id')->constrained()->cascadeOnDelete();
            $table->foreignId('reported_by')->constrained('users')->restrictOnDelete();
            $table->unsignedInteger('dewasa')->default(0);
            $table->unsignedInteger('anak')->default(0);
            $table->unsignedInteger('balita')->default(0);
            $table->unsignedInteger('bayi')->default(0);
            $table->unsignedInteger('ibu_hamil')->default(0);
            $table->unsignedInteger('lansia')->default(0);
            $table->unsignedInteger('disabilitas')->default(0);
            $table->string('note', 500)->nullable();
            $table->timestamp('recorded_at');
            $table->timestamp('synced_at');
            $table->foreignId('sync_batch_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at')->nullable();

            $table->index(['posko_id', 'recorded_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('posko_reports');
    }
};
