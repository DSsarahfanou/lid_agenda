<?php

use App\Http\Controllers\Api\AlertController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AvailabilityController;
use App\Http\Controllers\Api\BackupController;
use App\Http\Controllers\Api\BilanController;
use App\Http\Controllers\Api\ChargeController;
use App\Http\Controllers\Api\CronController;
use App\Http\Controllers\Api\ExportController;
use App\Http\Controllers\Api\GoalController;
use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Api\PublicationController;
use App\Http\Controllers\Api\PushSubscriptionController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', HealthController::class);

    // Déclencheur externe pour les rappels (hébergement avec mise en veille).
    Route::post('/cron/notifications', [CronController::class, 'notifications'])
        ->middleware('throttle:30,1');

    Route::prefix('auth')->group(function (): void {
        Route::middleware('throttle:10,1')->group(function (): void {
            Route::post('/register', [AuthController::class, 'register']);
            Route::post('/login', [AuthController::class, 'login']);
            Route::get('/google/redirect', [AuthController::class, 'googleRedirect']);
            Route::get('/google/callback', [AuthController::class, 'googleCallback']);
            Route::post('/google/exchange', [AuthController::class, 'googleExchange']);
        });

        Route::middleware('auth:sanctum')->group(function (): void {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
            Route::patch('/me', [AuthController::class, 'updateProfile']);
        });
    });

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::apiResource('tasks', TaskController::class);
        Route::post('/tasks/{task}/duplicate', [TaskController::class, 'duplicate']);
        Route::post('/tasks/{task}/restore', [TaskController::class, 'restore'])->withTrashed();
        Route::patch('/tasks/{task}/result', [TaskController::class, 'setResult']);

        Route::apiResource('goals', GoalController::class);

        Route::get('/settings', [SettingsController::class, 'show']);
        Route::patch('/settings', [SettingsController::class, 'update']);

        Route::get('/availability', [AvailabilityController::class, 'index']);
        Route::post('/availability', [AvailabilityController::class, 'store']);
        Route::delete('/availability/{slot}', [AvailabilityController::class, 'destroy']);

        Route::get('/charge', ChargeController::class);
        Route::get('/bilan', BilanController::class);

        Route::get('/export/json', [ExportController::class, 'json']);
        Route::get('/export/ics', [ExportController::class, 'ics']);
        Route::get('/export/csv', [ExportController::class, 'csv']);

        Route::get('/backups', [BackupController::class, 'index']);
        Route::post('/backups', [BackupController::class, 'store']);
        Route::get('/backups/{backup}', [BackupController::class, 'show']);
        Route::post('/backups/{backup}/restore', [BackupController::class, 'restore']);

        Route::get('/publications', [PublicationController::class, 'index']);
        Route::post('/publications', [PublicationController::class, 'store']);
        Route::get('/publications/{publication}', [PublicationController::class, 'show']);
        Route::post('/publications/{publication}/review', [PublicationController::class, 'review']);

        Route::get('/alerts', [AlertController::class, 'index']);
        Route::patch('/alerts/{alert}/read', [AlertController::class, 'markRead']);
        Route::post('/alerts/read-all', [AlertController::class, 'markAllRead']);

        Route::get('/push/public-key', [PushSubscriptionController::class, 'publicKey']);
        Route::post('/push/subscribe', [PushSubscriptionController::class, 'store']);
        Route::delete('/push/subscribe', [PushSubscriptionController::class, 'destroy']);
    });
});
