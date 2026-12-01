<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GoalResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $total = $this->linked_total ?? $this->tasks()->count();
        $done = $this->linked_done ?? $this->tasks()->where('result', 'done')->count();
        $computed = $this->mode === 'linked'
            ? ($total > 0 ? (int) round(100 * $done / $total) : 0)
            : (int) $this->progress;

        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'horizon' => $this->horizon,
            'deadline' => $this->deadline?->format('Y-m-d'),
            'mode' => $this->mode,
            'progress' => (int) $this->progress,
            'computed_progress' => $computed,
            'done_count' => $done,
            'total_count' => $total,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
