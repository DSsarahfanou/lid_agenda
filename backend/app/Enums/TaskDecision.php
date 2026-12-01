<?php

namespace App\Enums;

enum TaskDecision: string
{
    case Execute = 'execute';
    case Report = 'report';
    case Delegate = 'delegate';
    case Abandon = 'abandon';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
