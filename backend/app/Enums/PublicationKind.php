<?php

namespace App\Enums;

enum PublicationKind: string
{
    case Opportunity = 'opportunity';
    case Training = 'training';
    case Meeting = 'meeting';
    case Program = 'program';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
