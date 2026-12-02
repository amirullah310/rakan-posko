<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Cache hasil NeedCalculator per (posko, item). Ditulis ulang setiap recalculation.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('posko_needs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('posko_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->decimal('required_qty', 12, 3)->default(0);
            $table->decimal('available_qty', 12, 3)->default(0);
            $table->decimal('in_transit_qty', 12, 3)->default(0);
            $table->decimal('shortage_qty', 12, 3)->default(0);
            $table->decimal('coverage_days', 8, 2)->nullable();
            $table->timestamp('updated_at')->nullable();

            $table->unique(['posko_id', 'item_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('posko_needs');
    }
};
