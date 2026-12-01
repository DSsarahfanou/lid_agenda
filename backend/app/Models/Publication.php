<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Publication extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'title',
        'url',
        'kind',
        'coverage',
        'country',
        'entity',
        'summary',
        'event_date',
        'deadline',
        'author',
        'status',
        'submitted_at',
        'published_at',
        'review_note',
    ];

    protected function casts(): array
    {
        return [
            'event_date' => 'date:Y-m-d',
            'deadline' => 'date:Y-m-d',
            'submitted_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(PublicationReview::class);
    }

    public function alerts(): HasMany
    {
        return $this->hasMany(Alert::class);
    }
}
