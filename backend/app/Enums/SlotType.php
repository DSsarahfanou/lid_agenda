<?php

namespace App\Enums;

enum SlotType: string
{
    case Available = 'available';
    case Protected = 'protected';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
