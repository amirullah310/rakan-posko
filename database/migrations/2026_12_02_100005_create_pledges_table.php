<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pledges', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('posko_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->foreignId('volunteer_id')->constrained('users')->restrictOnDelete();
            $table->decimal('qty', 12, 3);
            $table->decimal('received_qty', 12, 3)->nullable();
            $table->string('status', 10)->default('diklaim');
            $table->timestamp('eta')->nullable();
            $table->string('note')->nullable();
            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->string('cancel_reason', 50)->nullable();
            $table->timestamps();

            $table->index(['posko_id', 'item_id', 'status']);
            $table->index(['volunteer_id', 'status']);
        });

        Schema::create('pledge_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pledge_id')->constrained()->cascadeOnDelete();
            $table->string('from_status', 10)->nullable();
            $table->string('to_status', 10);
            // user_id null berarti aksi sistem, misalnya klaim kedaluwarsa otomatis
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pledge_events');
        Schema::dropIfExists('pledges');
    }
};
