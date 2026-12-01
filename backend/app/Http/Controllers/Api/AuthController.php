<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Requests\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Http\Resources\UserSettingsResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Socialite\Facades\Socialite;

class AuthController extends Controller
{
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'name' => $request->string('name')->toString(),
            'email' => Str::lower($request->string('email')->toString()),
            'password' => $request->string('password')->toString(),
            'timezone' => $request->input('timezone', 'Africa/Porto-Novo'),
        ]);

        $token = $user->createToken('next')->plainTextToken;

        return response()->json([
            'user' => new UserResource($user->fresh()),
            'settings' => new UserSettingsResource($user->settings()->first()),
            'token' => $token,
            'token_type' => 'Bearer',
        ], 201);
    }

    public function login(LoginRequest $request): JsonResponse
    {
        $user = User::where('email', Str::lower($request->string('email')->toString()))->first();

        if (! $user || ! Hash::check($request->string('password')->toString(), $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['Les identifiants sont incorrects.'],
            ]);
        }

        $token = $user->createToken('next')->plainTextToken;

        return response()->json([
            'user' => new UserResource($user),
            'settings' => new UserSettingsResource($user->settings()->first()),
            'token' => $token,
            'token_type' => 'Bearer',
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Déconnecté.']);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'user' => new UserResource($user),
            'settings' => new UserSettingsResource($user->settings()->first()),
        ]);
    }

    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        if (isset($data['name'])) {
            $user->name = $data['name'];
        }

        if (isset($data['timezone'])) {
            $user->timezone = $data['timezone'];
        }

        if (! empty($data['password'])) {
            $user->password = $data['password'];
        }

        $user->save();

        return response()->json([
            'user' => new UserResource($user->fresh()),
            'settings' => new UserSettingsResource($user->settings()->first()),
        ]);
    }

    public function googleRedirect(): JsonResponse
    {
        if (! config('services.google.client_id') || ! config('services.google.client_secret')) {
            return response()->json([
                'message' => 'Google OAuth n’est pas configuré. Renseignez GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET.',
            ], 503);
        }

        $redirect = Socialite::driver('google')->stateless()->redirect();

        return response()->json(['url' => $redirect->getTargetUrl()]);
    }

    public function googleCallback(Request $request)
    {
        $frontend = rtrim((string) config('app.frontend_url'), '/');

        try {
            $googleUser = Socialite::driver('google')->stateless()->user();
        } catch (\Throwable $exception) {
            return redirect($frontend.'/auth/callback?error='.urlencode('Connexion Google interrompue.'));
        }

        if (! $googleUser->getEmail()) {
            return redirect($frontend.'/auth/callback?error='.urlencode('Google n’a pas fourni d’adresse email.'));
        }

        $user = User::where('email', Str::lower($googleUser->getEmail()))->first();

        if (! $user) {
            $user = User::create([
                'name' => $googleUser->getName() ?: 'Utilisateur Google',
                'email' => Str::lower($googleUser->getEmail()),
                'password' => Str::random(48),
                'google_id' => $googleUser->getId(),
                'avatar_url' => $googleUser->getAvatar(),
                'email_verified_at' => now(),
                'timezone' => 'Africa/Porto-Novo',
            ]);
        } else {
            $user->forceFill([
                'google_id' => $user->google_id ?: $googleUser->getId(),
                'avatar_url' => $googleUser->getAvatar() ?: $user->avatar_url,
                'email_verified_at' => $user->email_verified_at ?: now(),
            ])->save();
        }

        $code = Str::random(64);
        cache()->put('oauth_code:'.$code, $user->id, now()->addMinutes(2));

        return redirect($frontend.'/auth/callback?code='.$code);
    }

    public function googleExchange(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:128']]);
        $userId = cache()->pull('oauth_code:'.$data['code']);

        if (! $userId) {
            return response()->json(['message' => 'Code de connexion expiré ou invalide.'], 422);
        }

        $user = User::find($userId);

        if (! $user) {
            return response()->json(['message' => 'Utilisateur introuvable.'], 422);
        }

        $token = $user->createToken('next')->plainTextToken;

        return response()->json([
            'user' => new UserResource($user),
            'settings' => new UserSettingsResource($user->settings()->first()),
            'token' => $token,
            'token_type' => 'Bearer',
        ]);
    }
}
