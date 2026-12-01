<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserSettingsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'first_day' => (int) $this->first_day,
            'start_hour' => (int) $this->start_hour,
            'end_hour' => (int) $this->end_hour,
            'font' => (int) $this->font,
            'colors' => $this->colors,
            'availability' => $this->availability,
            'notifications' => (bool) $this->notifications,
            'reminders' => (bool) $this->reminders,
            'lead' => (int) $this->lead,
            'default_delays' => $this->default_delays ?? [],
            'morning' => (bool) $this->morning,
            'morning_time' => $this->morning_time,
            'morning_voice' => (bool) $this->morning_voice,
            'thought' => (bool) $this->thought,
            'thought_time' => $this->thought_time,
        ];
    }
}
