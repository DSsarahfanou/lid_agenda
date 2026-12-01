<?php

namespace App\Enums;

enum RecurrenceFrequency: string
{
    case None = 'none';
    case Daily = 'daily';
    case Weekly = 'weekly';
    case Monthly = 'monthly';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
