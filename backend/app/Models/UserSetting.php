<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserSetting extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'first_day',
        'start_hour',
        'end_hour',
        'font',
        'colors',
        'availability',
        'notifications',
        'reminders',
        'lead',
        'default_delays',
        'morning',
        'morning_time',
        'morning_voice',
        'thought',
        'thought_time',
    ];

    protected function casts(): array
    {
        return [
            'first_day' => 'integer',
            'start_hour' => 'integer',
            'end_hour' => 'integer',
            'font' => 'integer',
            'colors' => 'array',
            'availability' => 'array',
            'default_delays' => 'array',
            'notifications' => 'boolean',
            'reminders' => 'boolean',
            'lead' => 'integer',
            'morning' => 'boolean',
            'morning_voice' => 'boolean',
            'thought' => 'boolean',
        ];
    }

    public static function defaults(): array
    {
        return [
            'first_day' => 1,
            'start_hour' => 5,
            'end_hour' => 23,
            'font' => 100,
            'colors' => ['#c62828', '#0a3a9a', '#b87d00', '#178a53'],
            'availability' => [null, null, null, null, null, null, null],
            'notifications' => false,
            'reminders' => true,
            'lead' => 10,
            'default_delays' => [],
            'morning' => false,
            'morning_time' => '07:30',
            'morning_voice' => false,
            'thought' => false,
            'thought_time' => '12:30',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
