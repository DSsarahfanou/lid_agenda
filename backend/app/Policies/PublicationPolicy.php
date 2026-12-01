<?php

namespace App\Policies;

use App\Models\Publication;
use App\Models\User;

class PublicationPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Publication $publication): bool
    {
        return $publication->user_id === $user->id || $publication->status === 'published';
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Publication $publication): bool
    {
        return $publication->user_id === $user->id;
    }

    public function review(User $user, Publication $publication): bool
    {
        return $publication->user_id === $user->id;
    }

    public function delete(User $user, Publication $publication): bool
    {
        return $publication->user_id === $user->id;
    }
}
