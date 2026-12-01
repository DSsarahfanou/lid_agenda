<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'url' => $this->url,
            'kind' => $this->kind,
            'coverage' => $this->coverage,
            'country' => $this->country,
            'entity' => $this->entity,
            'summary' => $this->summary,
            'event_date' => $this->event_date?->format('Y-m-d'),
            'deadline' => $this->deadline?->format('Y-m-d'),
            'author' => $this->author,
            'status' => $this->status,
            'submitted_at' => $this->submitted_at?->toIso8601String(),
            'published_at' => $this->published_at?->toIso8601String(),
            'review_note' => $this->review_note,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
