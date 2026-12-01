<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SettingsRequest;
use App\Http\Resources\UserSettingsResource;
use App\Models\UserSetting;
use App\Services\BackupService;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function __construct(private readonly BackupService $backups)
    {
    }

    public function show(Request $request): UserSettingsResource
    {
        $settings = $request->user()->settings()->firstOrCreate([], UserSetting::defaults());

        return new UserSettingsResource($settings);
    }

    public function update(SettingsRequest $request): UserSettingsResource
    {
        $settings = $request->user()->settings()->firstOrCreate([], UserSetting::defaults());
        $settings->fill($request->validated());
        $settings->save();
        $this->backups->capture($request->user());

        return new UserSettingsResource($settings->fresh());
    }
}
