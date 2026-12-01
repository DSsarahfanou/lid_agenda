<?php

namespace App\Policies;

use App\Models\AvailabilitySlot;
use App\Models\User;

class AvailabilitySlotPolicy
{
    public function delete(User $user, AvailabilitySlot $slot): bool
    {
        return $slot->user_id === $user->id;
    }
}
