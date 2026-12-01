<?php

namespace App\Http\Requests;

use App\Enums\GoalHorizon;
use App\Enums\GoalMode;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GoalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:500'],
            'description' => ['nullable', 'string', 'max:5000'],
            'horizon' => ['sometimes', Rule::in(GoalHorizon::values())],
            'deadline' => ['nullable', 'date_format:Y-m-d'],
            'mode' => ['sometimes', Rule::in(GoalMode::values())],
            'progress' => ['sometimes', 'integer', 'min:0', 'max:100'],
        ];
    }
}
