<?php

namespace App\Http\Requests;

use App\Enums\SlotType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AvailabilityRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'day' => ['required', 'integer', 'min:0', 'max:6'],
            'start' => ['required', 'date_format:H:i'],
            'end' => ['required', 'date_format:H:i', 'after:start'],
            'label' => ['nullable', 'string', 'max:200'],
            'type' => ['sometimes', Rule::in(SlotType::values())],
        ];
    }
}
