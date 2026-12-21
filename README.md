# VAGALI CSD40° — Le Nerf Vague

Application web française d'éducation à la santé dédiée au nerf vague, inspirée du « Code Serge Dessel® — Livre 5 : Le Nerf Vague ».

**Stack :** React 19 · Vite 8 · TypeScript · Tailwind CSS v4 · Recharts (suivi VFC) · jsPDF (export PDF) · Express (serveur de dev, non déployé sur Pages) · données locales dans `localStorage`.

**Modules :** 01 Reset Rapide · 02 Plan 30 Jours · 03 Suivi VFC · 04 Preuves & Anatomie · 05 Débunking & Sécurité · 06 Régulation & Double Attention · 07 Code Serge Dessel® 360.

> Voir `RAPPORT-AUDIT-VAGALI.md` pour l'audit technique et les corrections prioritaires (sécurité des codes d'accès, dépendances, performances).

## 1. Lancer en local

Prérequis : **Node.js >= 24.12.0** (requis par les paquets Firebase ; `.nvmrc` et `.node-version` fixent `24.12.0`).

```bash
npm install          # .npmrc active legacy-peer-deps (conflit esbuild / Vite 8)
npm run dev          # http://localhost:3000 (tsx + Vite en mode développement)
```

Build production :

```bash
npm run build        # génère dist/
npm run start        # sert dist/ via Express (NODE_ENV=production conseillé)
```

## 2. Déploiement Cloudflare Pages connecté à GitHub

Le frontend n'effectue aucun appel `/api` (vérifié dans `src/`) : il se déploie donc tel quel en **statique sur Cloudflare Pages**. Le fichier `server.ts` (Express) n'est pas exécuté sur Pages — voir la note en fin de guide.

### Étape 1 — Envoyer le code sur GitHub

Depuis la racine du projet (le dépôt attendu est `https://github.com/codesergedessel/<NOM-DU-DÉPÔT>`) :

```bash
git init
git add .
git commit -m "VAGALI CSD40° — application initiale"
git branch -M main
git remote add origin https://github.com/codesergedessel/<NOM-DU-DÉPÔT>.git
git push -u origin main
```

- Si le dépôt existe déjà avec des fichiers (README initial fourni par GitHub) : `git pull origin main --rebase` avant le `push`.
- Avec la 2FA, le mot de passe du push doit être un **Personal Access Token** (GitHub → Settings → Developer settings → Personal access tokens, scope `repo`).

### Étape 2 — Connecter le dépôt dans Cloudflare

1. Ouvrir le tableau de bord : <https://dash.cloudflare.com> → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Autoriser l'accès à GitHub, puis sélectionner le dépôt `codesergedessel/<NOM-DU-DÉPÔT>`.
3. Renseigner les paramètres de build :

   | Champ | Valeur |
   |---|---|
   | Project name | `vagali-csd40` |
   | Production branch | `main` |
   | Framework preset | `None` |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Root directory | `/` |

4. Onglet **Environment variables (advanced)** ajouter : `NODE_VERSION` = `24.12.0` (ou laisser Cloudflare lire `.nvmrc` / `.node-version`).
5. **Save and Deploy**. Le premier build prend 1–3 min ; le site est publié sur `https://vagali-csd40.pages.dev` (nom adapté selon le projet).

### Étape 3 — Fonctionnement automatique

- Chaque `git push` sur `main` redéploie automatiquement la production.
- Chaque Pull Request reçoit un aperçu de déploiement pré-production.
- Domaine personnalisé : onglet **Custom domains** du projet Pages (ex. `vagali.codesergedessel.com`).

## 3. Déploiement alternatif direct (CLI Wrangler, sans GitHub)

```bash
npx wrangler login
npm run build
npm run deploy:pages        # = npx wrangler pages deploy dist
```

## 4. Notes importantes

- **`server.ts` / Express n'est pas utilisé par Cloudflare Pages.** Les routes `/api/*` (`/api/health`, `/api/auth/*`, admin Supabase) ne répondront pas sur Pages ; le frontend ne les appelle pas actuellement. Si une API devient nécessaire : soit des **Cloudflare Functions** (dossier `functions/`), soit un hôte Node distinct (Cloud Run, Render, Fly.io, VPS).
- `.env` est ignoré par `.gitignore` ; les secrets (`SUPABASE_*`, `GEMINI_API_KEY`) se saisissent dans les variables de build de Pages, jamais dans le dépôt.
- `package-lock.json` est commité (npm). `bun.lock` est exclu du dépôt pour une détection de paquets unifiée sur Pages.
- Le code d'accès payant est aujourd'hui validé côté navigateur ; à revoir serveur avant commercialisation (point P0 du rapport d'audit).
- <!-- rebuild-trigger: 2026-12-21 -->
