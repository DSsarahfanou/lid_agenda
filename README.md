# LiD Agenda — API Laravel + Next.js

Application multi-utilisateurs de planification inspirée des quatre quadrants LiD
(important / urgent). Le backend expose une API JSON, le frontend Next.js sert
l'interface et relaie les appels via un BFF qui conserve le jeton Sanctum dans un
cookie HTTP-only.

## Architecture

```
.
├── backend/    API Laravel 12 + Sanctum + Socialite (MySQL / MariaDB)
└── frontend/   Next.js 16 (App Router) + React 19 + Tailwind 4 + TypeScript
```

- **Authentification** : email + mot de passe, ou Google OAuth.
- **Jeton** : token Sanctum renvoyé par l'API, stocké côté Next dans le cookie
  `lid_token` (HTTP-only, SameSite=Lax). Aucun jeton n'est exposé au JavaScript
  du navigateur.
- **BFF** : `/api/auth/*` (connexion, inscription, déconnexion, Google) et
  `/api/proxy/[...path]` (relais authentifié vers `/api/v1/*`).
- **Protection des pages** : `frontend/src/proxy.ts` redirige vers `/login` si le
  cookie est absent.
- **Données** : MySQL/MariaDB, une ligne `user_settings` créée automatiquement à
  l'inscription, sauvegardes versionnées (5 dernières conservées).

## Fonctionnalités

- Agenda hebdomadaire et liste d'activités avec filtres, recherche et corbeille.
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

## Prérequis

- PHP 8.2+ avec les extensions `pdo_mysql`, `mbstring`, `openssl`, `fileinfo`.
- Composer 2.
- Node.js 20+ et npm.
- MySQL 8 ou MariaDB 10.4+.

## Installation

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

## Google OAuth

1. Dans Google Cloud Console, créez un identifiant OAuth 2.0 de type
   « Application Web ».
2. Ajoutez l'URI de redirection autorisée :
   `http://localhost:8000/api/v1/auth/google/callback`.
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
| POST / DELETE | `/push/subscribe` | Abonnements notifications |

Authentification : en-tête `Authorization: Bearer <token>`.

## Tests

```bash
cd backend
php artisan test
```

Les tests couvrent l'authentification, la récurrence, les conflits de version,
la restauration, l'isolation entre utilisateurs, le calcul de charge et les
exports ICS.

```bash
cd frontend
npx tsc --noEmit
npm run build
```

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

## Production

- Servez le backend derrière HTTPS et renseignez `APP_URL` / `FRONTEND_URL`.
- Passez `APP_ENV=production` et `APP_DEBUG=false`.
- Le cookie BFF passe automatiquement en `Secure` lorsque `NODE_ENV=production`.
- Configurez un service de démarrage pour MariaDB/MySQL.
