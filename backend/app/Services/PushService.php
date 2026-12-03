<?php

namespace App\Services;

use App\Models\PushSubscription;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;

class PushService
{
    public function configured(): bool
    {
        return filled(config('webpush.public_key')) && filled(config('webpush.private_key'));
    }

    /**
     * Envoie une notification à tous les appareils abonnés d'un utilisateur.
     *
     * @param  array{title: string, body?: string, url?: string, tag?: string}  $payload
     * @return int Nombre de notifications mises en file.
     */
    public function send(User $user, array $payload): int
    {
        if (! $this->configured()) {
            return 0;
        }

        $subscriptions = $user->pushSubscriptions()->get();

        if ($subscriptions->isEmpty()) {
            return 0;
        }

        $webPush = new WebPush([
            'VAPID' => [
                'subject' => (string) config('webpush.subject'),
                'publicKey' => (string) config('webpush.public_key'),
                'privateKey' => (string) config('webpush.private_key'),
            ],
        ]);

        $webPush->setDefaultOptions([
            'TTL' => (int) config('webpush.ttl', 3600),
            'urgency' => 'high',
        ]);

        $body = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $queued = 0;

        foreach ($subscriptions as $subscription) {
            if (! $subscription->public_key || ! $subscription->auth_token) {
                continue;
            }

            $webPush->queueNotification(
                new Subscription(
                    $subscription->endpoint,
                    $subscription->public_key,
                    $subscription->auth_token,
                    $subscription->content_encoding,
                ),
                $body,
            );
            $queued++;
        }

        if ($queued === 0) {
            return 0;
        }

        foreach ($webPush->flush() as $report) {
            if ($report->isSuccess()) {
                continue;
            }

            $status = $report->getResponse()?->getStatusCode();

            if ($report->isSubscriptionExpired() || in_array($status, [404, 410], true)) {
                PushSubscription::where('endpoint', $report->getEndpoint())->delete();
            }

            Log::warning('Push notification failed', [
                'endpoint' => $report->getEndpoint(),
                'status' => $status,
                'reason' => $report->getReason(),
            ]);
        }

        return $queued;
    }
}
