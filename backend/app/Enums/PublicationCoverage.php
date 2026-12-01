<?php

namespace App\Enums;

enum PublicationCoverage: string
{
    case National = 'national';
    case International = 'international';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
