<?php

namespace App\Enums;

enum GoalMode: string
{
    case Manual = 'manual';
    case Linked = 'linked';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
