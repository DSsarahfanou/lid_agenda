<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ChargeCalculator;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ChargeController extends Controller
{
    public function __invoke(Request $request, ChargeCalculator $calculator): JsonResponse
    {
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);

        return response()->json([
            'from' => $data['from'],
            'to' => $data['to'],
            ...$calculator->compute($request->user(), $data['from'], $data['to']),
        ]);
    }
}
