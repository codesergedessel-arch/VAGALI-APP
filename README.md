# VAGALI CSD40° — Le Nerf Vague

Application web française d'éducation à la santé dédiée au nerf vague, inspirée du « Code Serge Dessel® — Livre 5 : Le Nerf Vague ».

**Stack :** React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · Recharts (suivi VFC) · jsPDF (export PDF) · **Firebase Authentication** (`code-serge-dessel`) · **API centrale Cloudflare** (`https://csd-access-api.codesergedessel.workers.dev` + D1) · Express (`server.ts`, serveur de dev local uniquement).

**Modules :** 01 Reset Rapide · 02 Plan 30 Jours · 03 Suivi VFC · 04 Preuves & Anatomie · 05 Débunking & Sécurité · 06 Régulation & Double Attention · 07 Code Serge Dessel® 360.

> Voir `RAPPORT-AUDIT-VAGALI.md` pour l'état technique actuel de l'architecture et des nettoyages réalisés.

## 1. Lancer en local

Prérequis : **Node.js >= 24.12.0** (requis par les paquets Firebase ; `.nvmrc` et `.node-version` fixent `24.12.0`).

```bash
npm ci               # installe les dépendances exactement depuis package-lock.json
npm run dev          # http://localhost:3000 (tsx + Vite en mode développement)
```

Variables publiques à définir dans `.env` (voir `.env.example`, aucune clé secrète) :
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID` (`code-serge-dessel`)
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

Vérifications et build de production :

```bash
npx tsx src/services/userDataSync.test.ts
npx tsc --noEmit
npm run build        # génère dist/
```

## 2. Authentification et droits d'accès

- **Authentification** : compte Firebase e-mail / mot de passe commun aux applications Code Serge Dessel® (projet `code-serge-dessel`).
- **Vérification des droits** : effectuée exclusivement côté serveur auprès de l'API centrale Cloudflare (`GET /access/check?app=VAGALI`, `POST /access/activate`) avec le jeton Firebase ID Token en en-tête `Authorization: Bearer`. Aucun droit d'accès ni code n'est validé côté navigateur.
- **Synchronisation des données** : `GET /data/state?app=VAGALI` et `PUT /data/state` (`{ app, state, expectedRevision }`) avec cache local `localStorage` et gestion optimiste des conflits (`409`). La préférence de navigation `activeModule` reste strictement locale au navigateur.

## 3. Déploiement Cloudflare Workers Builds

Le frontend est compilé en assets statiques dans `dist/` et publié via **Cloudflare Workers Builds** (configuration dans `wrangler.toml`, `[assets] directory = "./dist"`, `not_found_handling = "single-page-application"`).

- **Dépôt GitHub lié** : `codesergedessel-arch/VAGALI-APP`, branche **`main`**
- **URL de production** : `https://vagali-app.codesergedessel.workers.dev`
- **Paramètres de build** :
  - Build command : `npm run build`
  - Node.js : `24.12.0` (détecté via `.nvmrc` / `.node-version`, ou variable `NODE_VERSION = 24.12.0`)
  - Variables d'environnement de build : les variables publiques `VITE_FIREBASE_*`
- Voir `GUIDE-LIAISON-GIT.md` et `DEPLOIEMENT-WINDOWS.md` pour le détail opérationnel.

## 4. Notes techniques

- **`server.ts` (Express)** n'est utilisé qu'en développement local (`npm run dev` / `npm run start`) ; Cloudflare Workers Builds publie uniquement les assets statiques de `dist/`.
- `.env` et `.aistudio/` sont ignorés par `.gitignore` ; aucun secret serveur n'est présent dans le dépôt.
- `package-lock.json` est commité (npm) et `.npmrc` conserve `legacy-peer-deps=true`. `bun.lock` est exclu du dépôt.
