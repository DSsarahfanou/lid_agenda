<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\BackupResource;
use App\Models\Backup;
use App\Services\BackupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BackupController extends Controller
{
    public function __construct(private readonly BackupService $backups)
    {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        return BackupResource::collection(
            $request->user()->backups()->orderByDesc('revision')->limit(20)->get()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $backup = $this->backups->capture($request->user());

        return (new BackupResource($backup))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Backup $backup): JsonResponse
    {
        $this->authorize('view', $backup);

        return response()->json($backup->data, 200, [
            'Content-Disposition' => 'attachment; filename="LiD-Agenda-version-'.$backup->revision.'.json"',
        ]);
    }

    public function restore(Request $request, Backup $backup): JsonResponse
    {
        $this->authorize('restore', $backup);
        $this->backups->restore($request->user(), $backup);
        $this->backups->capture($request->user());

        return response()->json([
            'message' => 'Sauvegarde restaurée.',
        ]);
    }
}
