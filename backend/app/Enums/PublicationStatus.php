<?php

namespace App\Enums;

enum PublicationStatus: string
{
    case Submitted = 'submitted';
    case Published = 'published';
    case Revision = 'revision';
    case Rejected = 'rejected';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
