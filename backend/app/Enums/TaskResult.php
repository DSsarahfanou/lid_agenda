<?php

namespace App\Enums;

enum TaskResult: string
{
    case Todo = 'todo';
    case Progress = 'progress';
    case Done = 'done';
    case Partial = 'partial';
    case NotDone = 'notdone';

    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
