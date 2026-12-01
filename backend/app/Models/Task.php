<?php

namespace App\Models;

use App\Casts\NullableBoolean;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'user_id',
        'goal_id',
        'task_series_id',
        'title',
        'date',
        'time',
        'end_date',
        'end_time',
        'all_day',
        'duration',
        'margin',
        'margin_mode',
        'margin_value',
        'travel',
        'supervision',
        'important',
        'urgent',
        'priority_order',
        'category',
        'location',
        'notes',
        'decision',
        'result',
        'comment',
        'unplanned',
        'fixed',
        'deadline',
        'delegate_to',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'date' => 'date:Y-m-d',
            'end_date' => 'date:Y-m-d',
            'deadline' => 'date:Y-m-d',
            'all_day' => 'boolean',
            'unplanned' => 'boolean',
            'fixed' => 'boolean',
            'important' => NullableBoolean::class,
            'urgent' => NullableBoolean::class,
            'duration' => 'integer',
            'margin' => 'float',
            'margin_value' => 'float',
            'travel' => 'integer',
            'supervision' => 'integer',
            'priority_order' => 'integer',
            'version' => 'integer',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function goal(): BelongsTo
    {
        return $this->belongsTo(Goal::class);
    }

    public function series(): BelongsTo
    {
        return $this->belongsTo(TaskSeries::class, 'task_series_id');
    }

    public function reminders(): HasMany
    {
        return $this->hasMany(TaskReminder::class);
    }

    public function histories(): HasMany
    {
        return $this->hasMany(TaskHistory::class);
    }

    public function scopeForUser($query, int $userId)
    {
        return $query->where('user_id', $userId);
    }
}
