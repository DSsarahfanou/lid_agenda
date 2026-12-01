<?php

namespace App\Http\Requests;

use App\Enums\PublicationCoverage;
use App\Enums\PublicationKind;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PublicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:500'],
            'url' => ['required', 'url', 'regex:/^https?:\/\//i', 'max:2048'],
            'kind' => ['sometimes', Rule::in(PublicationKind::values())],
            'coverage' => ['sometimes', Rule::in(PublicationCoverage::values())],
            'country' => ['nullable', 'string', 'max:100'],
            'entity' => ['nullable', 'string', 'max:200'],
            'summary' => ['nullable', 'string', 'max:5000'],
            'event_date' => ['nullable', 'date_format:Y-m-d'],
            'deadline' => ['nullable', 'date_format:Y-m-d'],
            'author' => ['nullable', 'string', 'max:200'],
        ];
    }
}
