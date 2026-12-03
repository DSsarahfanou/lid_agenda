<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Minishlink\WebPush\VAPID;

class GenerateVapidKeys extends Command
{
    protected $signature = 'lid:vapid-keys';

    protected $description = 'Génère une paire de clés VAPID pour les notifications push.';

    public function handle(): int
    {
        try {
            $keys = VAPID::createVapidKeys();
        } catch (\Throwable $exception) {
            $this->error('Génération impossible : '.$exception->getMessage());
            $this->line('Sur un système sans configuration OpenSSL complète, utilisez la commande Node :');
            $this->line("node -e \"const c=require('crypto');const e=c.createECDH('prime256v1');e.generateKeys();const b=x=>Buffer.from(x).toString('base64url');console.log('VAPID_PUBLIC_KEY='+b(e.getPublicKey()));console.log('VAPID_PRIVATE_KEY='+b(e.getPrivateKey()));\"");

            return self::FAILURE;
        }

        $this->info('Ajoutez ces variables à votre environnement :');
        $this->newLine();
        $this->line('VAPID_PUBLIC_KEY='.$keys['publicKey']);
        $this->line('VAPID_PRIVATE_KEY='.$keys['privateKey']);
        $this->line('VAPID_SUBJECT='.config('app.url'));
        $this->newLine();
        $this->warn('Ne commitez jamais la clé privée.');

        return self::SUCCESS;
    }
}
