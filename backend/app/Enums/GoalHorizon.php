<?php

namespace App\Enums;

enum GoalHorizon: string
{
    case Short = 'short';
    case Medium = 'medium';
    case Long = 'long';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
