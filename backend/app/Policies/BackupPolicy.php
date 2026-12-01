<?php

namespace App\Policies;

use App\Models\Backup;
use App\Models\User;

class BackupPolicy
{
    public function view(User $user, Backup $backup): bool
    {
        return $backup->user_id === $user->id;
    }

    public function restore(User $user, Backup $backup): bool
    {
        return $backup->user_id === $user->id;
    }
}
