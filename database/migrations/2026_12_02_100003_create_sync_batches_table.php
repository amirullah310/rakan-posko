<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('sync_batches', function (Blueprint $table) {
            $table->id();
            $table->string('device_id', 64);
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->foreignId('posko_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('received')->default(0);
            $table->unsignedSmallInteger('accepted')->default(0);
            $table->unsignedSmallInteger('duplicates')->default(0);
            $table->unsignedSmallInteger('rejected')->default(0);
            $table->timestamp('client_sent_at')->nullable();
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sync_batches');
    }
};
