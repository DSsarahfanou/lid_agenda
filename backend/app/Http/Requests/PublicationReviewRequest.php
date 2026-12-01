<?php

namespace App\Http\Requests;

use App\Enums\PublicationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PublicationReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in([
                PublicationStatus::Published->value,
                PublicationStatus::Revision->value,
                PublicationStatus::Rejected->value,
            ])],
            'checked' => ['sometimes', 'boolean'],
            'note' => ['nullable', 'string', 'max:2000', 'required_if:status,revision,rejected'],
        ];
    }
}
