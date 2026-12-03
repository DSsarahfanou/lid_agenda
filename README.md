# LiD Agenda — API Laravel + Next.js

Application multi-utilisateurs de planification inspirée des quatre quadrants LiD
(important / urgent). Le backend expose une API JSON, le frontend Next.js sert
l'interface et relaie les appels via un BFF qui conserve le jeton Sanctum dans un
cookie HTTP-only.

## Architecture

```
.
├── backend/    API Laravel 12 + Sanctum + Socialite (MySQL/MariaDB en local, PostgreSQL en production)
├── frontend/   Next.js 16 (App Router) + React 19 + Tailwind 4 + TypeScript
├── design/     Ressources graphiques sources (logo, couverture de l'agenda papier)
├── render.yaml Blueprint Render (API Docker + PostgreSQL)
└── README.md
```

- **Authentification** : email + mot de passe, ou Google OAuth.
- **Jeton** : token Sanctum renvoyé par l'API, stocké côté Next dans le cookie
  `lid_token` (HTTP-only, SameSite=Lax, `Secure` en production). Aucun jeton
  n'est exposé au JavaScript du navigateur.
- **BFF** : `/api/auth/*` (connexion, inscription, déconnexion, Google) et
  `/api/proxy/[...path]` (relais authentifié vers `/api/v1/*`).
- **Protection des pages** : `frontend/src/proxy.ts` redirige vers `/login` si le
  cookie est absent.
- **Données** : une ligne `user_settings` créée automatiquement à l'inscription,
  sauvegardes versionnées (5 dernières conservées).
- **Notifications** : Web Push (VAPID) + service worker, planificateur Laravel
  ou déclencheur externe pour les hébergements avec mise en veille.

## Fonctionnalités

- Tableau de bord : priorités du jour, charge, quadrants, objectifs, alertes.
- Agenda avec vues **jour**, **semaine** et **mois**, recherche, filtre par
  quadrant, masquage des activités terminées, ajout direct par créneau.
- Quatre quadrants LiD, décisions (exécuter, reporter, déléguer, abandonner) et
  réalisations (à faire, en cours, terminé, partiel, non fait).
- Récurrence quotidienne / hebdomadaire / mensuelle, avec modification limitée à
  une occurrence, aux suivantes ou à toute la série.
- Rappels multiples par activité, marges en minutes ou pourcentage, trajets,
  supervision, délégation.
- Objectifs court / moyen / long terme, progression manuelle ou calculée depuis
  les activités liées.
- Calcul de charge sur une période : temps engagé, capacité, dépassement,
  activités sans durée, écarts horaires.
- Bilan : statistiques, activités, créneaux déplacés, imprévus.
- Publications communautaires avec workflow de validation (publiée, à corriger,
  refusée) et alertes.
- Disponibilités détaillées par jour (plages disponibles / protégées).
- Exports JSON, ICS (calendrier) et CSV, sauvegardes et restauration.
- Notifications push : rappels d'activités, brief du matin, pensée du jour.
- Interface responsive (ordinateur, tablette, smartphone), thème LiD et mode
  impression de l'agenda.

## Prérequis

- PHP 8.2+ avec `pdo_mysql` (local) et/ou `pdo_pgsql` (production), `mbstring`,
  `openssl`, `fileinfo`, `curl`.
- Composer 2.
- Node.js 20+ et npm.
- MySQL 8 / MariaDB 10.4+ en local, ou PostgreSQL 15+.

## Installation locale

### 1. Backend

```bash
cd backend
composer install
cp .env.example .env       # Windows : copy .env.example .env
php artisan key:generate
```

Renseignez la base dans `backend/.env` :

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=lid_agenda
DB_USERNAME=root
DB_PASSWORD=

APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

Créez la base puis migrez et chargez la démonstration :

```sql
CREATE DATABASE lid_agenda CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```bash
php artisan migrate:fresh --seed
php artisan serve
```

Compte de démonstration : `demo@lid-agenda.test` / `password`.

> Avec XAMPP sous Windows, démarrez MariaDB manuellement :
> `Start-Process -FilePath "C:\xampp\mysql\bin\mysqld.exe" -ArgumentList "--defaults-file=C:\xampp\mysql\bin\my.ini","--standalone" -WindowStyle Hidden`

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # Windows : copy .env.example .env.local
npm run dev
```

`frontend/.env.local` :

```env
API_URL=http://127.0.0.1:8000
```

L'application est disponible sur http://localhost:3000.

## Notifications push

### Générer les clés VAPID

```bash
cd backend
php artisan lid:vapid-keys
```

Sur un poste Windows dont OpenSSL ne permet pas la génération, utilisez Node :

```bash
node -e "const c=require('crypto');const e=c.createECDH('prime256v1');e.generateKeys();const b=x=>Buffer.from(x).toString('base64url');console.log('VAPID_PUBLIC_KEY='+b(e.getPublicKey()));console.log('VAPID_PRIVATE_KEY='+b(e.getPrivateKey()));"
```

Ajoutez ensuite dans `backend/.env` :

```env
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=https://votre-api.example.com
CRON_SECRET=une-chaine-aleatoire-longue
```

Ne commitez jamais la clé privée.

### Envoi des rappels

- **Local / serveur toujours actif** : `php artisan schedule:work` (ou une tâche
  cron `* * * * * cd backend && php artisan schedule:run`). La commande
  `lid:send-notifications` tourne chaque minute.
- **Hébergement avec mise en veille** (offre gratuite Render) : configurez un
  planificateur externe (cron-job.org, UptimeRobot…) sur :

  ```
  POST https://votre-api.example.com/api/v1/cron/notifications
  X-Cron-Secret: <CRON_SECRET>
  ```

  Un appel par minute réveille le service et envoie les rappels dus.

L'utilisateur active les notifications depuis **Réglages → Notifications**.
Le navigateur doit autoriser les notifications ; HTTPS est requis (hors
`localhost`).

## Google OAuth

1. Dans Google Cloud Console, créez un identifiant OAuth 2.0 de type
   « Application Web ».
2. Ajoutez l'URI de redirection autorisée :
   `http://localhost:8000/api/v1/auth/google/callback` en local, et
   `https://votre-api.example.com/api/v1/auth/google/callback` en production.
3. Renseignez `backend/.env` :

```env
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/auth/google/callback
```

Sans ces variables, le bouton Google renvoie un message explicite (503) et la
connexion par email reste disponible.

## API (aperçu)

Toutes les routes sont préfixées par `/api/v1`.

| Méthode | Route | Description |
| --- | --- | --- |
| GET | `/health` | Vérification de santé |
| POST | `/auth/register` | Inscription |
| POST | `/auth/login` | Connexion (retourne un token) |
| POST | `/auth/logout` | Révocation du token courant |
| GET / PATCH | `/auth/me` | Profil |
| GET / POST | `/tasks` | Liste / création (récurrence) |
| GET / PATCH / DELETE | `/tasks/{task}` | Détail / modification / suppression |
| POST | `/tasks/{task}/duplicate` | Duplication |
| POST | `/tasks/{task}/restore` | Restauration |
| PATCH | `/tasks/{task}/result` | Mise à jour de la réalisation |
| GET / POST | `/goals` | Objectifs |
| GET / PATCH | `/settings` | Préférences |
| GET / POST / DELETE | `/availability` | Plages de disponibilité |
| GET | `/charge?from=&to=` | Calcul de charge |
| GET | `/bilan?from=&to=` | Bilan de période |
| GET | `/export/json\|ics\|csv` | Exports |
| GET / POST | `/backups` | Versions de sauvegarde |
| POST | `/backups/{backup}/restore` | Restauration d'une version |
| GET / POST | `/publications` | Publications |
| POST | `/publications/{publication}/review` | Validation |
| GET | `/alerts` | Alertes |
| GET | `/push/public-key` | Clé publique VAPID |
| POST / DELETE | `/push/subscribe` | Abonnements notifications |
| POST | `/cron/notifications` | Déclencheur externe (secret) |

Authentification : en-tête `Authorization: Bearer <token>`.

## Tests

```bash
cd backend
php artisan test

cd ../frontend
npx tsc --noEmit
npm run build
```

Les tests couvrent l'authentification, la récurrence, les conflits de version,
la restauration, l'isolation entre utilisateurs, le calcul de charge et les
exports ICS.

## Déploiement en production

### Backend sur Render (Docker + PostgreSQL)

Le fichier `render.yaml` décrit la base PostgreSQL et le service web Docker.

1. Poussez le dépôt sur GitHub.
2. Dans Render : **New → Blueprint**, sélectionnez le dépôt.
3. Renseignez les variables marquées `sync: false` :
   `APP_URL`, `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS`, `GOOGLE_CLIENT_ID`,
   `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `VAPID_SUBJECT`,
   `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`.
4. Après le premier déploiement, remplacez `APP_URL` et `FRONTEND_URL` par les
   URL réelles Render/Vercel, puis redéployez.
5. Vérifiez `https://votre-api.onrender.com/api/v1/health`.

Le conteneur exécute automatiquement `php artisan migrate --force` au démarrage
(voir `backend/docker/entrypoint.sh`). Les seeders ne tournent que si
`RUN_SEEDERS=true`.

> L'offre gratuite Render met le service en veille. Pour des rappels fiables,
> configurez le déclencheur externe décrit plus haut, ou utilisez une instance
> toujours active.

### Frontend sur Vercel

1. Importez le dépôt dans Vercel et choisissez le dossier `frontend`.
2. Ajoutez la variable d'environnement de production :

   ```env
   API_URL=https://lid-agenda-api.onrender.com
   ```

   Sur Vercel, si `API_URL` est absent, invalide ou encore réglé sur
   `localhost`, le frontend retombe automatiquement sur l'API de production
   ci-dessus. En local, il utilise `http://127.0.0.1:8000`.

3. Déployez. **Toute modification de variable d'environnement exige un nouveau
   déploiement** (Vercel ne met pas à jour une version déjà construite).
4. Vérifiez `https://votre-front.vercel.app/api/health` : la réponse doit
   indiquer `api.reachable: true` et `api.status: 200`.
5. Le cookie `lid_token` passe automatiquement en `Secure`.
6. Mettez à jour `FRONTEND_URL` et `CORS_ALLOWED_ORIGINS` côté Render avec l'URL
   Vercel, puis redéployez l'API.

### Dépannage production

- **`/api/auth/login` renvoie 500 sur Vercel** : l'API n'est pas joignable depuis
  la fonction serveur. Ouvrez `https://votre-front.vercel.app/api/health` :
  - `api.reachable: false` avec `configured: false` : aucune `API_URL` n'est
    définie sur Vercel. Le fallback de production devrait prendre le relais ;
    vérifiez que le déploiement contient bien la dernière version.
  - `api.reachable: false` avec une mauvaise `url` : corrigez `API_URL` dans
    **Vercel → Settings → Environment Variables**, puis **redéployez**.
- **Les variables de `backend/.env` n'affectent pas Render.** Render utilise
  uniquement les variables définies dans son tableau de bord (ou `render.yaml`).
  Toute modification dans Render exige un redéploiement du service.
- **Google renvoie 503 en production** : `GOOGLE_CLIENT_ID`,
  `GOOGLE_CLIENT_SECRET` et `GOOGLE_REDIRECT_URI` doivent être renseignés dans
  Render, et l'URI de redirection doit être autorisée dans Google Cloud Console.
- **Premier accès en production** : la base Render est vide. Créez le premier
  compte via l'écran d'inscription ; le compte de démonstration local n'existe
  pas automatiquement en production.

### Liste de contrôle

- `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY` généré.
- `DB_CONNECTION=pgsql` et `DB_URL` fournis par Render.
- `CACHE_STORE=database`, `SESSION_DRIVER=database`, `QUEUE_CONNECTION=sync`.
- HTTPS actif sur l'API et le frontend.
- `CORS_ALLOWED_ORIGINS` limité aux domaines réels.
- Clés VAPID et `CRON_SECRET` définies, jamais commitées.
- Migrations exécutées, `/api/v1/health` répond `200`.
- Rappels vérifiés avec `php artisan lid:send-notifications --dry-run`.

## Règles métier principales

- Une activité peut être sans date (non planifiée) ou planifiée avec heure.
- Une heure de fin sans date de fin doit être postérieure à l'heure de début ;
  pour un créneau nocturne, indiquez la date du lendemain.
- L'heure de fin et la durée ne sont pas obligatoires.
- Une marge en pourcentage est convertie en minutes à partir de la durée.
- Les activités déléguées comptent leur temps de supervision, pas leur durée.
- La capacité provient des plages détaillées si elles existent, sinon du tableau
  de disponibilité hebdomadaire.
- Chaque modification ou suppression d'activité enregistre un historique et une
  version de sauvegarde.

## Notes

- Les migrations sont compatibles MySQL/MariaDB et PostgreSQL ; les colonnes
  `after()` sont ignorées par PostgreSQL.
- Le planificateur interne (`php artisan schedule:work`) est lancé par
  l'entrypoint Docker ; le déclencheur externe reste disponible pour les offres
  avec mise en veille.
- Les icônes de l'application sont générées par les conventions Next.js
  (`frontend/src/app/icon.png` et `apple-icon.png`).
