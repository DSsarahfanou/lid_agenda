<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\GoalRequest;
use App\Http\Resources\GoalResource;
use App\Models\Goal;
use App\Services\BackupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class GoalController extends Controller
{
    public function __construct(private readonly BackupService $backups)
    {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $goals = $request->user()->goals()
            ->withCount([
                'tasks as linked_total',
                'tasks as linked_done' => fn ($query) => $query->where('result', 'done'),
            ])
            ->orderBy('created_at')
            ->get();

        return GoalResource::collection($goals);
    }

    public function store(GoalRequest $request): JsonResponse
    {
        $goal = $request->user()->goals()->create([
            'horizon' => 'short',
            'mode' => 'manual',
            'progress' => 0,
            ...$request->validated(),
        ]);

        $this->backups->capture($request->user());

        return (new GoalResource($goal))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Goal $goal): GoalResource
    {
        $this->authorize('view', $goal);

        return new GoalResource($goal->loadCount([
            'tasks as linked_total',
            'tasks as linked_done' => fn ($query) => $query->where('result', 'done'),
        ]));
    }

    public function update(GoalRequest $request, Goal $goal): GoalResource
    {
        $this->authorize('update', $goal);
        $goal->fill($request->validated());
        $goal->save();
        $this->backups->capture($request->user());

        return new GoalResource($goal->fresh()->loadCount([
            'tasks as linked_total',
            'tasks as linked_done' => fn ($query) => $query->where('result', 'done'),
        ]));
    }

    public function destroy(Request $request, Goal $goal): JsonResponse
    {
        $this->authorize('delete', $goal);
        $goal->delete();
        $this->backups->capture($request->user());

        return response()->json(null, 204);
    }
}
