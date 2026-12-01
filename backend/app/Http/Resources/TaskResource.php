<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'date' => $this->date?->format('Y-m-d'),
            'time' => $this->time,
            'end_date' => $this->end_date?->format('Y-m-d'),
            'end_time' => $this->end_time,
            'all_day' => (bool) $this->all_day,
            'duration' => $this->duration,
            'margin' => (float) $this->margin,
            'margin_mode' => $this->margin_mode,
            'margin_value' => (float) $this->margin_value,
            'travel' => (int) $this->travel,
            'supervision' => (int) $this->supervision,
            'important' => $this->important,
            'urgent' => $this->urgent,
            'order' => (int) $this->priority_order,
            'category' => $this->category,
            'location' => $this->location,
            'notes' => $this->notes,
            'decision' => $this->decision,
            'result' => $this->result,
            'comment' => $this->comment,
            'unplanned' => (bool) $this->unplanned,
            'fixed' => (bool) $this->fixed,
            'deadline' => $this->deadline?->format('Y-m-d'),
            'delegate_to' => $this->delegate_to,
            'goal_id' => $this->goal_id,
            'series_id' => $this->task_series_id,
            'version' => (int) $this->version,
            'reminders' => $this->whenLoaded('reminders', fn () => $this->reminders->pluck('minutes_before')->values()->all()),
            'histories' => $this->whenLoaded('histories', fn () => $this->histories->map(fn ($history) => [
                'id' => $history->id,
                'type' => $history->type,
                'before' => $history->before,
                'created_at' => $history->created_at?->toIso8601String(),
            ])->values()->all()),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
