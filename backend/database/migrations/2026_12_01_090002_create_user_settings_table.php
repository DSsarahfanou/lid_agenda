<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('first_day')->default(1);
            $table->unsignedTinyInteger('start_hour')->default(5);
            $table->unsignedTinyInteger('end_hour')->default(23);
            $table->unsignedSmallInteger('font')->default(100);
            $table->json('colors')->nullable();
            $table->json('availability')->nullable();
            $table->boolean('notifications')->default(false);
            $table->boolean('reminders')->default(true);
            $table->unsignedSmallInteger('lead')->default(10);
            $table->json('default_delays')->nullable();
            $table->boolean('morning')->default(false);
            $table->string('morning_time', 5)->default('07:30');
            $table->boolean('morning_voice')->default(false);
            $table->boolean('thought')->default(false);
            $table->string('thought_time', 5)->default('12:30');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_settings');
    }
};
