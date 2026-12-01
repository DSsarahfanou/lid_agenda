<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'first_day' => ['sometimes', 'integer', 'in:0,1'],
            'start_hour' => ['sometimes', 'integer', 'min:0', 'max:23'],
            'end_hour' => ['sometimes', 'integer', 'min:1', 'max:24', 'gt:start_hour'],
            'font' => ['sometimes', 'integer', 'in:100,115,130'],
            'colors' => ['sometimes', 'array', 'size:4'],
            'colors.*' => ['regex:/^#[0-9a-f]{6}$/i'],
            'availability' => ['sometimes', 'array', 'size:7'],
            'availability.*' => ['nullable', 'integer', 'min:0', 'max:1440'],
            'notifications' => ['sometimes', 'boolean'],
            'reminders' => ['sometimes', 'boolean'],
            'lead' => ['sometimes', 'integer', 'min:0', 'max:10080'],
            'default_delays' => ['sometimes', 'array'],
            'default_delays.*' => ['integer', 'min:0', 'max:10080'],
            'morning' => ['sometimes', 'boolean'],
            'morning_time' => ['sometimes', 'date_format:H:i'],
            'morning_voice' => ['sometimes', 'boolean'],
            'thought' => ['sometimes', 'boolean'],
            'thought_time' => ['sometimes', 'date_format:H:i'],
        ];
    }
}
