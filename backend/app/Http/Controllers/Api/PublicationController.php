<?php

namespace App\Http\Controllers\Api;

use App\Enums\PublicationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\PublicationRequest;
use App\Http\Requests\PublicationReviewRequest;
use App\Http\Resources\PublicationResource;
use App\Models\Alert;
use App\Models\Publication;
use App\Models\PublicationReview;
use App\Services\BackupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class PublicationController extends Controller
{
    public function __construct(private readonly BackupService $backups)
    {
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $publications = Publication::query()
            ->where(function ($query) use ($request): void {
                $query->where('user_id', $request->user()->id)
                    ->orWhere('status', PublicationStatus::Published->value);
            })
            ->orderByDesc('created_at')
            ->limit(500)
            ->get();

        return PublicationResource::collection($publications);
    }

    public function store(PublicationRequest $request): JsonResponse
    {
        $publication = $request->user()->publications()->create([
            'kind' => 'opportunity',
            'coverage' => 'national',
            'status' => PublicationStatus::Submitted->value,
            'author' => $request->user()->name,
            ...$request->validated(),
            'submitted_at' => now(),
        ]);

        $this->backups->capture($request->user());

        return (new PublicationResource($publication))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Request $request, Publication $publication): PublicationResource
    {
        $this->authorize('view', $publication);

        return new PublicationResource($publication);
    }

    public function review(PublicationReviewRequest $request, Publication $publication): PublicationResource
    {
        $this->authorize('review', $publication);
        $data = $request->validated();

        if ($publication->status !== PublicationStatus::Submitted->value) {
            throw ValidationException::withMessages([
                'status' => 'Cette information n’est pas en attente de validation.',
            ]);
        }

        if ($data['status'] === PublicationStatus::Published->value && empty($data['checked'])) {
            throw ValidationException::withMessages([
                'checked' => 'Confirmez la vérification avant publication.',
            ]);
        }

        if (in_array($data['status'], [PublicationStatus::Revision->value, PublicationStatus::Rejected->value], true)
            && empty($data['note'])) {
            throw ValidationException::withMessages([
                'note' => 'Précisez la correction ou le motif du refus.',
            ]);
        }

        $from = $publication->status;
        $publication->status = $data['status'];
        $publication->review_note = $data['note'] ?? null;
        $publication->published_at = $data['status'] === PublicationStatus::Published->value ? now() : null;
        $publication->save();

        PublicationReview::create([
            'publication_id' => $publication->id,
            'reviewer_id' => $request->user()->id,
            'from_status' => $from,
            'to_status' => $publication->status,
            'note' => $data['note'] ?? null,
            'created_at' => now(),
        ]);

        if ($publication->status === PublicationStatus::Published->value) {
            Alert::create([
                'user_id' => $publication->user_id,
                'publication_id' => $publication->id,
                'text' => 'Nouvelle publication : '.$publication->title,
            ]);
        }

        $this->backups->capture($request->user());

        return new PublicationResource($publication->fresh());
    }
}
