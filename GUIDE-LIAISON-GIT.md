# Liaison GitHub ↔ Cloudflare Workers Builds — `VAGALI-APP`

## Architecture actuelle

- **Dépôt GitHub central** : `codesergedessel-arch/VAGALI-APP` (branche de production **`main`**).
- **Déploiement** : **Cloudflare Workers Builds** avec assets statiques définis dans `wrangler.toml` (`[assets] directory = "./dist"`, `not_found_handling = "single-page-application"`).
- **URL de production** : `https://vagali-app.codesergedessel.workers.dev`.
- **Authentification & droits** : Firebase Authentication (`code-serge-dessel`) + API centrale Cloudflare (`https://csd-access-api.codesergedessel.workers.dev`).

Chaque `git push` sur `main` déclenche automatiquement un build Cloudflare Workers Builds et met à jour le site de production.

## Prérequis dans le dépôt (`main`)

Les fichiers suivants doivent être présents à la racine du dépôt :

- `package.json` (`engines.node: ">=24.12.0"`)
- `package-lock.json` (lockfile npm complet avec URL `resolved`, empreintes `integrity` et dépendances optionnelles multi-plateformes)
- `.npmrc` (`legacy-peer-deps=true`)
- `.nvmrc` et `.node-version` (`24.12.0`)
- `wrangler.toml`

Ne jamais commiter `.env`, `.aistudio/`, `node_modules/`, `dist/` ni `bun.lock` (tous exclus par `.gitignore`).

## Configuration dans le dashboard Cloudflare

1. **Workers & Pages** → sélectionner le Worker VAGALI (`vagali-app`).
2. Onglet **Settings** → **Builds** → connecter le dépôt GitHub `codesergedessel-arch/VAGALI-APP`.
3. Vérifier les paramètres de build :

   | Champ | Valeur |
   |---|---|
   | Production branch | `main` |
   | Build command | `npm run build` |
   | Root directory | `/` |
   | Variable `NODE_VERSION` | `24.12.0` *(ou détection automatique via `.nvmrc` / `.node-version`)* |

4. Configurer les **variables d'environnement de build** publiques (jamais de secret dans le dépôt) :
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN` (`code-serge-dessel.firebaseapp.com`)
   - `VITE_FIREBASE_PROJECT_ID` (`code-serge-dessel`)
   - `VITE_FIREBASE_STORAGE_BUCKET` (`code-serge-dessel.firebasestorage.app`)
   - `VITE_FIREBASE_MESSAGING_SENDER_ID` (`377773011253`)
   - `VITE_FIREBASE_APP_ID`

5. Enregistrer puis déclencher un nouveau build depuis `main`.

## Fonctionnement après connexion

- Mise à jour : `git push origin main`.
- Un déploiement **Retry build** dans Cloudflare rejoue le **même commit SHA** : pour tester un nouveau commit, vérifier que le SHA affiché correspond bien au dernier `HEAD` de `main`.
- Vérifier que le domaine `vagali-app.codesergedessel.workers.dev` est autorisé dans Firebase Authentication (*Authorized domains*) et dans les règles CORS du Worker central `csd-access-api`.

## Dépannage

| Symptôme au build | Correction |
|---|---|
| `npm ci` signale des paquets manquants (ex. `@esbuild/*` ou `firebase`) | Vérifier le SHA du commit construit par Cloudflare et que `package-lock.json` est à jour et complet sur `main` |
| `EBADENGINE` (Node 22 au lieu de 24) | Vérifier `NODE_VERSION = 24.12.0` dans Cloudflare et la présence de `.nvmrc` / `.node-version` |
| `ERESOLVE unable to resolve dependency tree` | Vérifier que `.npmrc` (`legacy-peer-deps=true`) est présent à la racine de `main` |
| Build vert mais page inchangée | Actualisation forcée `Ctrl + F5` ou attente de 1 à 2 minutes (cache CDN) |
