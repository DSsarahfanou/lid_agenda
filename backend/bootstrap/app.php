<?php

use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Render (et la plupart des proxies) termine le TLS : on fait confiance
        // aux en-têtes X-Forwarded-* pour détecter correctement HTTPS.
        $middleware->trustProxies(at: '*');

        // Les appels API non authentifiés doivent recevoir un JSON 401, jamais
        // une redirection vers une page de connexion inexistante.
        $middleware->redirectGuestsTo(
            fn (Request $request) => $request->is('api/*') ? null : '/login'
        );
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (AuthenticationException $exception) {
            return response()->json(
                ['message' => __('auth.unauthenticated')],
                401
            );
        });
    })->create();
