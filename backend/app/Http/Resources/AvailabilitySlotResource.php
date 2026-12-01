<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AvailabilitySlotResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'day' => (int) $this->day,
            'start' => $this->start,
            'end' => $this->end,
            'label' => $this->label,
            'type' => $this->type,
        ];
    }
}
