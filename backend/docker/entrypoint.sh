#!/bin/sh
set -e

# Render (et la plupart des hébergeurs) fournit le port à écouter.
: "${PORT:=80}"
sed -ri "s/Listen 80/Listen ${PORT}/g" /etc/apache2/ports.conf
sed -ri "s/:80/:${PORT}/g" /etc/apache2/sites-available/000-default.conf

cd /var/www/html

php artisan config:clear
php artisan route:clear

# Migrations idempotentes à chaque déploiement.
php artisan migrate --force

# Les données de démonstration ne sont créées que sur demande explicite.
if [ "${RUN_SEEDERS:-false}" = "true" ]; then
    php artisan db:seed --force
fi

php artisan storage:link || true

# Cache de production (les variables d'environnement sont disponibles au runtime).
php artisan config:cache
php artisan route:cache

# Planificateur intégré : rappels et briefs quotidiens.
php artisan schedule:work > /proc/1/fd/1 2>&1 &

exec "$@"
