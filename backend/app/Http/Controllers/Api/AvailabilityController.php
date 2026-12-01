<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AvailabilityRequest;
use App\Http\Resources\AvailabilitySlotResource;
use App\Models\AvailabilitySlot;
use App\Services\BackupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class AvailabilityController extends Controller
{
    public function __construct(private readonly BackupService $backups)
    {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $slots = $request->user()->availabilitySlots()
            ->orderBy('day')
            ->orderBy('start')
            ->get();

        return AvailabilitySlotResource::collection($slots);
    }

    public function store(AvailabilityRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['type'] = $data['type'] ?? 'available';

        $overlap = $request->user()->availabilitySlots()
            ->where('day', $data['day'])
            ->where('type', $data['type'])
            ->where('start', '<', $data['end'])
            ->where('end', '>', $data['start'])
            ->exists();

        if ($overlap) {
            throw ValidationException::withMessages([
                'start' => 'Cette plage chevauche une plage existante du même type.',
            ]);
        }

        $slot = $request->user()->availabilitySlots()->create($data);
        $this->backups->capture($request->user());

        return (new AvailabilitySlotResource($slot))
            ->response()
            ->setStatusCode(201);
    }

    public function destroy(Request $request, AvailabilitySlot $slot): JsonResponse
    {
        $this->authorize('delete', $slot);
        $slot->delete();
        $this->backups->capture($request->user());

        return response()->json(null, 204);
    }
}
