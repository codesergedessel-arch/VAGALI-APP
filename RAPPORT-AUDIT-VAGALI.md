# Rapport d'architecture et d'audit — VAGALI CSD40°

Mise à jour : 2026-12-21 · Stack : React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · Firebase Authentication · API centrale Cloudflare Worker + D1 · Cloudflare Workers Builds (assets statiques)

## 1. Périmètre fonctionnel

Application web française d'éducation à la santé autour du **nerf vague** (« Code Serge Dessel® — Livre 5 : Le Nerf Vague »), structurée en 7 modules accessibles après vérification des droits côté serveur :

| # | Module | Contenu principal | Fichier |
|---|---|---|---|
| 01 | `urgence` | Reset Rapide froid + soupir (< 60 s), minuteur de plongée et cycles de soupir | `src/components/ModuleUrgence.tsx` |
| 02 | `plan30` | Plan d'action 30 jours : routines matin / journée / soir, cases à cocher, notes stress/sommeil | `src/components/ModulePlan30Jours.tsx` |
| 03 | `vfc` | Suivi hebdomadaire de la VFC (graphiques Recharts), export PDF (jsPDF), relevés quotidiens | `src/components/ModuleSuiviVfc.tsx` |
| 04 | `preuves` | Anatomie du nerf vague, branches, états polyvagaux, preuves scientifiques, médias | `src/components/ModulePreuvesAnatomie.tsx` |
| 05 | `debunk` | Débunking des idées reçues, quiz, FAQ, signes d'extinction vagale | `src/components/ModuleDebunking.tsx` |
| 06 | `regulation` | Régulation par double attention, cohérence cardiaque, démos Wayne Cook / neuro-vasculaire | `src/components/ModuleRegulationDoubleAttention.tsx` |
| 07 | `csd360` | Présentation Code Serge Dessel®, comparatif et vision globale | `src/components/ModuleCodeSergeDessel.tsx` |

## 2. Architecture actuelle

- **Front (`src/`)** : `App.tsx` coordonne la session authentifiée, l'état métier (`localStorage` en cache local) et la navigation des 7 modules (`activeModule` traité comme préférence strictement locale). Contenu éditorial dans `src/data/vagusContent.ts`.
- **Authentification (`src/services/firebaseClient.ts`)** : Firebase Authentication e-mail / mot de passe sur le projet partagé **`code-serge-dessel`** (commun à VAGALI, AXISFIT40+ et ChiroNutrition). Configuration injectée via `VITE_FIREBASE_*`.
- **Vérification des droits (`src/services/centralAuthBridge.ts`)** : mode strictement *fail-closed* auprès de l'API centrale **`https://csd-access-api.codesergedessel.workers.dev`** (`Authorization: Bearer <ID_TOKEN>`) :
  - `GET /access/check?app=VAGALI` (droits client, abonnement intégral, testeur 60 jours, développeur permanent) ;
  - `POST /access/activate` (liaison serveur d'un code testeur ou développeur au compte Firebase).
  - Aucun code d'accès ni droit n'est validé côté navigateur.
- **Synchronisation des données (`src/services/userDataSync.ts`)** :
  - `GET /data/state?app=VAGALI` et `PUT /data/state` (`{ app, state, expectedRevision }`) ;
  - verrou de synchronisation unique (`createSyncCoordinator`), compteur de mutations (`mutationSeq`), validation stricte de `revision` (aucun repli silencieux à `0`), gestion bornée des conflits HTTP `409`, isolation stricte par UID Firebase ;
  - préférence `activeModule` exclue des clés synchronisées et des requêtes `PUT`.
- **Serveur local (`server.ts`)** : Express utilisé uniquement pour le développement local (`npm run dev`, middleware Vite) et la route `GET /api/health`. Non déployé sur Cloudflare.
- **Déploiement** : **Cloudflare Workers Builds** à partir du dépôt `codesergedessel-arch/VAGALI-APP` (`main`), configuration `wrangler.toml` (`[assets] directory = "./dist"`, `not_found_handling = "single-page-application"`). URL de production : `https://vagali-app.codesergedessel.workers.dev`.
- **Ancien système Supabase** : retiré de l'architecture active (plus aucun appel ni configuration Supabase dans le code local).

## 3. Contrôles et tests disponibles

- **Tests unitaires de synchronisation** : `npx tsx src/services/userDataSync.test.ts` (15 scénarios couvrant `revision`, conflits `409`, verrou de concurrence, isolation inter-comptes, conservation locale des 7 modules).
- **Typage** : `npx tsc --noEmit`.
- **Build production** : `npm run build` (`vite build` → `dist/`).
- **Installation reproductible** : `npm ci` sous **Node.js `24.12.0`** et `npm@10.9.2` (`.nvmrc` et `.node-version` fixés à `24.12.0`, `.npmrc` avec `legacy-peer-deps=true`).

## 4. Nettoyages réalisés et pistes d'amélioration restantes

- **Nettoyages effectués** :
  - retrait des dépendances inutilisées (`@google/genai`, `motion`, `class-variance-authority`, `autoprefixer`, `esbuild`), de `components/ui/button.tsx`, `lib/utils.ts`, des 2 images PNG non référencées et de `bun.lock` ;
  - régénération propre de `package-lock.json` avec les URL `resolved`, empreintes `integrity` et dépendances optionnelles multi-plateformes (`@esbuild/*`) ;
  - mise à jour de la documentation sur l'architecture Firebase + API centrale Cloudflare + Workers Builds ;
  - ajout de `.aistudio/` à `.gitignore` et retrait du script obsolète `deploy:pages`.
- **Points techniques restants (non bloquants)** :
  - **Poids du bundle principal** : `dist/assets/index-*.js` ≈ `1,9 Mo` (`545 Ko` gzip) ; un chargement dynamique de `recharts`, `jspdf` et `html2canvas` dans le module VFC réduirait le chargement initial.
  - **Variables facultatives de build Cloudflare** : renseigner `VITE_FIREBASE_STORAGE_BUCKET` et `VITE_FIREBASE_MESSAGING_SENDER_ID` dans l'environnement de build Cloudflare pour une parité complète avec `.env` local.
  - **Nettoyage côté dépôt GitHub** : supprimer l'ancien fichier obsolète `server/supabase.ts` s'il est encore présent sur `main`.
  - **Reliquats de code mineurs (optionnels)** : exports inutilisés `DAYS_60_MS` et `normalizeAccessCode` dans `src/utils/accessControl.ts`, anciennes clés de migration `localStorage` dans `src/App.tsx`.
  - **Dépendances optionnelles liées à `src/index.css`** : vérifier si `@fontsource-variable/geist` et `shadcn` restent nécessaires.
  - **Contenu éditorial** : la relecture scientifique et juridique des modules « Preuves » et « Débunking » reste recommandée (mention de non-avis médical déjà présente).
