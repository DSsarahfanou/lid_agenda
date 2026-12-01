<?php

namespace App\Http\Requests;

use App\Enums\TaskDecision;
use App\Enums\TaskResult;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:500'],
            'date' => ['nullable', 'date_format:Y-m-d'],
            'time' => ['nullable', 'date_format:H:i'],
            'end_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:date'],
            'end_time' => ['nullable', 'date_format:H:i'],
            'all_day' => ['sometimes', 'boolean'],
            'duration' => ['nullable', 'integer', 'min:1', 'max:10080'],
            'margin' => ['nullable', 'numeric', 'min:0', 'max:10080'],
            'margin_mode' => ['sometimes', Rule::in(['minutes', 'percent'])],
            'margin_value' => ['nullable', 'numeric', 'min:0', 'max:1000'],
            'travel' => ['nullable', 'integer', 'min:0', 'max:10080'],
            'supervision' => ['nullable', 'integer', 'min:0', 'max:10080'],
            'important' => ['nullable', 'boolean'],
            'urgent' => ['nullable', 'boolean'],
            'order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'priority_order' => ['nullable', 'integer', 'min:0', 'max:9999'],
            'category' => ['nullable', 'string', 'max:100'],
            'location' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:20000'],
            'decision' => ['sometimes', Rule::in(TaskDecision::values())],
            'result' => ['sometimes', Rule::in(TaskResult::values())],
            'comment' => ['nullable', 'string', 'max:20000'],
            'unplanned' => ['sometimes', 'boolean'],
            'fixed' => ['sometimes', 'boolean'],
            'deadline' => ['nullable', 'date_format:Y-m-d'],
            'delegate_to' => ['nullable', 'string', 'max:200'],
            'goal_id' => [
                'nullable',
                'integer',
                Rule::exists('goals', 'id')->where(fn ($query) => $query->where('user_id', $this->user()->id)),
            ],
            'reminder_delays' => ['nullable', 'array'],
            'reminder_delays.*' => ['integer', 'min:0', 'max:10080'],
            'repeat' => ['sometimes', Rule::in(['none', 'daily', 'weekly', 'monthly'])],
            'interval' => ['sometimes', 'integer', 'min:1', 'max:365'],
            'count' => ['sometimes', 'integer', 'min:1', 'max:366'],
            'scope' => ['sometimes', Rule::in(['one', 'following', 'all'])],
            'version' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
