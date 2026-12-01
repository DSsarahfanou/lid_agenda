<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\AlertResource;
use App\Models\Alert;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AlertController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        return AlertResource::collection(
            $request->user()->alerts()->orderByDesc('created_at')->limit(100)->get()
        );
    }

    public function markRead(Request $request, Alert $alert): AlertResource
    {
        $this->authorize('update', $alert);

        if (! $alert->read_at) {
            $alert->read_at = now();
            $alert->save();
        }

        return new AlertResource($alert);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $request->user()->alerts()->whereNull('read_at')->update(['read_at' => now()]);

        return response()->json(['message' => 'Alertes marquées comme lues.']);
    }
}
