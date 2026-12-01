<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\TaskRequest;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use App\Services\BackupService;
use App\Services\TaskService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function __construct(
        private readonly TaskService $tasks,
        private readonly BackupService $backups,
    ) {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $query = $request->user()->tasks()->with(['reminders', 'histories']);

        if ($request->boolean('trashed')) {
            $query->onlyTrashed();
        }

        if ($request->filled('result')) {
            $query->where('result', $request->string('result')->toString());
        }

        if ($request->filled('goal_id')) {
            $query->where('goal_id', $request->integer('goal_id'));
        }

        if ($request->has('unplanned')) {
            $query->where('unplanned', $request->boolean('unplanned'));
        }

        if ($request->filled('from')) {
            $from = $request->string('from')->toString();
            $query->where(function ($builder) use ($from): void {
                $builder->whereNull('end_date')->whereDate('date', '>=', $from)
                    ->orWhereDate('end_date', '>=', $from);
            });
        }

        if ($request->filled('to')) {
            $query->whereDate('date', '<=', $request->string('to')->toString());
        }

        if ($request->filled('query')) {
            $search = '%'.$request->string('query')->toString().'%';
            $query->where(function ($builder) use ($search): void {
                $builder->where('title', 'like', $search)
                    ->orWhere('notes', 'like', $search)
                    ->orWhere('category', 'like', $search);
            });
        }

        $tasks = $query
            ->orderByRaw('date is null')
            ->orderBy('date')
            ->orderBy('time')
            ->limit(2000)
            ->get();

        return TaskResource::collection($tasks);
    }

    public function store(TaskRequest $request): JsonResponse
    {
        $tasks = $this->tasks->create($request->user(), $request->validated());
        $tasks->each(fn (Task $task) => $task->load(['reminders', 'histories']));
        $this->backups->capture($request->user());

        return TaskResource::collection($tasks)
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Task $task): TaskResource
    {
        $this->authorize('view', $task);

        return new TaskResource($task->load(['reminders', 'histories']));
    }

    public function update(TaskRequest $request, Task $task): TaskResource
    {
        $this->authorize('update', $task);

        $updated = $this->tasks->update(
            $request->user(),
            $task,
            $request->validated(),
            $request->string('scope', 'one')->toString()
        );

        $this->backups->capture($request->user());

        return new TaskResource($updated->load(['reminders', 'histories']));
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        $this->authorize('delete', $task);
        $this->tasks->remove($request->user(), $task);
        $this->backups->capture($request->user());

        return response()->json(null, 204);
    }

    public function duplicate(Request $request, Task $task): JsonResponse
    {
        $this->authorize('duplicate', $task);
        $copy = $this->tasks->duplicate($request->user(), $task);
        $this->backups->capture($request->user());

        return (new TaskResource($copy->load(['reminders', 'histories'])))
            ->response()
            ->setStatusCode(201);
    }

    public function restore(Request $request, Task $task): TaskResource
    {
        $this->authorize('restore', $task);
        $restored = $this->tasks->restore($request->user(), $task);
        $this->backups->capture($request->user());

        return new TaskResource($restored->load(['reminders', 'histories']));
    }

    public function setResult(Request $request, Task $task): TaskResource
    {
        $this->authorize('setResult', $task);
        $data = $request->validate([
            'result' => ['required', Rule::in(['todo', 'progress', 'done', 'partial', 'notdone'])],
            'comment' => ['nullable', 'string', 'max:20000'],
        ]);

        $updated = $this->tasks->setResult(
            $request->user(),
            $task,
            $data['result'],
            $data['comment'] ?? null
        );

        $this->backups->capture($request->user());

        return new TaskResource($updated->load(['reminders', 'histories']));
    }
}
