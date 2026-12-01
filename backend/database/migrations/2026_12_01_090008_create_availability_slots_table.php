<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('availability_slots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('day');
            $table->string('start', 5);
            $table->string('end', 5);
            $table->string('label', 200)->nullable();
            $table->string('type', 20)->default('available');
            $table->timestamps();

            $table->index(['user_id', 'type', 'day']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('availability_slots');
    }
};
