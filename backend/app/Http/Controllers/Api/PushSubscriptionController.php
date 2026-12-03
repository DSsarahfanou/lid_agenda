<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\PushSubscriptionRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PushSubscriptionController extends Controller
{
    public function publicKey(): JsonResponse
    {
        return response()->json([
            'public_key' => config('webpush.public_key'),
            'configured' => filled(config('webpush.public_key')) && filled(config('webpush.private_key')),
        ]);
    }

    public function store(PushSubscriptionRequest $request): JsonResponse
    {
        $data = $request->validated();
        $subscription = $request->user()->pushSubscriptions()->updateOrCreate(
            ['endpoint' => $data['endpoint']],
            [
                'public_key' => $data['public_key'] ?? null,
                'auth_token' => $data['auth_token'] ?? null,
                'content_encoding' => $data['content_encoding'] ?? null,
            ]
        );

        return response()->json([
            'id' => $subscription->id,
            'message' => 'Abonnement aux notifications enregistré.',
        ], 201);
    }

    public function destroy(Request $request): JsonResponse
    {
        $data = $request->validate([
            'endpoint' => ['required', 'string', 'max:512'],
        ]);

        $request->user()->pushSubscriptions()
            ->where('endpoint', $data['endpoint'])
            ->delete();

        return response()->json(null, 204);
    }
}
