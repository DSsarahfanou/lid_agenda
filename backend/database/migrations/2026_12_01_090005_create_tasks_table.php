<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tasks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('goal_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('task_series_id')->nullable()->constrained('task_series')->nullOnDelete();
            $table->string('title', 500);
            $table->date('date')->nullable();
            $table->string('time', 5)->nullable();
            $table->date('end_date')->nullable();
            $table->string('end_time', 5)->nullable();
            $table->boolean('all_day')->default(false);
            $table->unsignedSmallInteger('duration')->nullable();
            $table->decimal('margin', 8, 2)->default(0);
            $table->string('margin_mode', 20)->default('minutes');
            $table->decimal('margin_value', 8, 2)->default(0);
            $table->unsignedSmallInteger('travel')->default(0);
            $table->unsignedSmallInteger('supervision')->default(0);
            $table->boolean('important')->nullable();
            $table->boolean('urgent')->nullable();
            $table->unsignedSmallInteger('priority_order')->default(0);
            $table->string('category', 100)->nullable();
            $table->string('location', 500)->nullable();
            $table->text('notes')->nullable();
            $table->string('decision', 20)->default('execute');
            $table->string('result', 20)->default('todo');
            $table->text('comment')->nullable();
            $table->boolean('unplanned')->default(false);
            $table->boolean('fixed')->default(false);
            $table->date('deadline')->nullable();
            $table->string('delegate_to', 200)->nullable();
            $table->unsignedInteger('version')->default(1);
            $table->softDeletes();
            $table->timestamps();

            $table->index(['user_id', 'date']);
            $table->index(['user_id', 'result']);
            $table->index(['user_id', 'deleted_at']);
            $table->index(['user_id', 'task_series_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tasks');
    }
};
