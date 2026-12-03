<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Web Push (VAPID)
    |--------------------------------------------------------------------------
    |
    | Generate a key pair once with:
    |   php artisan lid:vapid-keys
    |
    | Keep the private key secret. The public key is exposed to the browser so
    | it can subscribe to push notifications.
    |
    */

    'subject' => env('VAPID_SUBJECT', env('APP_URL', 'http://localhost')),

    'public_key' => env('VAPID_PUBLIC_KEY'),

    'private_key' => env('VAPID_PRIVATE_KEY'),

    'ttl' => (int) env('VAPID_TTL', 3600),

];
