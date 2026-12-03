<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;

class CronController extends Controller
{
    /**
     * Point d'entrée pour un planificateur externe (cron-job.org, UptimeRobot…).
     *
     * Sur un hébergement qui met le conteneur en veille (offre gratuite Render),
     * le planificateur interne ne tourne pas en continu. Un appel régulier à
     * cette route réveille le service et envoie les rappels dus.
     */
    public function notifications(Request $request): JsonResponse
    {
        $secret = (string) config('app.cron_secret');

        if ($secret === '') {
            return response()->json([
                'message' => 'CRON_SECRET n’est pas configuré.',
            ], 503);
        }

        $provided = (string) ($request->header('X-Cron-Secret') ?: $request->query('secret', ''));

        if (! hash_equals($secret, $provided)) {
            return response()->json(['message' => 'Non autorisé.'], 403);
        }

        Artisan::call('lid:send-notifications');

        return response()->json([
            'status' => 'ok',
            'output' => trim(Artisan::output()),
            'time' => now()->toIso8601String(),
        ]);
    }
}
