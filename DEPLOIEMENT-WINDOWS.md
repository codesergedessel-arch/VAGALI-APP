# Déploiement direct Cloudflare Workers — Option B (terminal Windows)

Méthode manuelle (hors déclenchement automatique GitHub) : on construit les assets statiques dans `dist/`, puis on déploie le Worker statique défini dans `wrangler.toml` (`vagali-app.codesergedessel.workers.dev`).

## Prérequis

- **Node.js >= 24.12.0** installé : <https://nodejs.org> (vérifier avec `node -v` dans le terminal).
- Le dépôt local **`VAGALI-APP`** (`codesergedessel-arch/VAGALI-APP`, branche `main`).
- Fichier `.env` local contenant les variables publiques `VITE_FIREBASE_*` (projet `code-serge-dessel`).
- Navigateur connecté à votre compte Cloudflare pour l'autorisation Wrangler.

## Étapes (PowerShell ou Git Bash)

```powershell
cd "<dossier du dépôt VAGALI-APP>"

# 1. Installer les dépendances exactement depuis package-lock.json
npm ci

# 2. Vérifier les types et les tests de synchronisation
npx tsc --noEmit
npx tsx src/services/userDataSync.test.ts

# 3. Construire le site statique dans dist/
npm run build

# 4. Connexion à Cloudflare (ouvre une page d'autorisation dans le navigateur)
npx wrangler login

# 5. Déployer via wrangler.toml (assets statiques ./dist)
npx wrangler deploy
```

La configuration dans `wrangler.toml` publie uniquement `./dist` avec `not_found_handling = "single-page-application"` sur le Worker de production (`https://vagali-app.codesergedessel.workers.dev`).

## Redéployer après une modification

```powershell
npm run build
npx wrangler deploy
```

## Variante sans navigateur (token API)

1. Cloudflare dashboard → **My Profile → API Tokens** → Create Token → permission **Edit Cloudflare Workers**.
2. Dans le terminal :

```powershell
$env:CLOUDFLARE_API_TOKEN="collez_le_token"
npx wrangler deploy
```

Ne commitez jamais le token ni le fichier `.env` dans le dépôt.

## Points importants

- Pour le déploiement automatique sur `git push`, utiliser la connexion **Cloudflare Workers Builds** vers `codesergedessel-arch/VAGALI-APP` (voir `GUIDE-LIAISON-GIT.md`).
- Le serveur Express (`server.ts`) n'est pas déployé sur Cloudflare : il sert uniquement au développement local (`npm run dev`).
- L'authentification passe par **Firebase Authentication** (`code-serge-dessel`) et les droits/données par l'API centrale **`https://csd-access-api.codesergedessel.workers.dev`**.
- Après un déploiement, si l'ancienne version reste visible : actualisation forcée `Ctrl + F5` ou attente de quelques dizaines de secondes (cache CDN).

## Dépannage rapide

| Problème | Solution |
|---|---|
| `npm ci` signale un écart de lockfile | Vérifier que le `package-lock.json` complet issu de `main` est présent à la racine |
| `wrangler: command not found` | Utiliser `npx wrangler …` |
| Compte Cloudflare erroné | `npx wrangler logout` puis `npx wrangler login` |
| Variables Firebase manquantes au build | Vérifier la présence des 6 variables publiques `VITE_FIREBASE_*` dans `.env` (ou dans les variables de build Cloudflare) |
| `node -v` absent ou < 24.12.0 | Installer Node.js >= 24.12.0 puis rouvrir le terminal |
