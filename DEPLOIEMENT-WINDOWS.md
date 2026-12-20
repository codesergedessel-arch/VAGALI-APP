# Déploiement direct Cloudflare Pages — Option B (terminal Windows)

Méthode sans GitHub : on construit le site sur le PC, puis on envoie le dossier `dist/` sur le projet Cloudflare Pages **`vagali-csd40`** (compte `ac334d7ff22abdd762508331995d5772`).

## Prérequis

- **Node.js >= 24.12.0** installé : <https://nodejs.org> (vérifier avec `node -v` dans le terminal).
- Le dossier extrait du projet : `C:\Users\EFW\Downloads\VAGALI-APP-main`.
- Navigateur connecté à votre compte Cloudflare pour l'autorisation Wrangler.

## Étapes (PowerShell ou Git Bash)

```powershell
cd C:\Users\EFW\Downloads\VAGALI-APP-main

# 1. Installer les dépendances (--legacy-peer-deps requis : conflit esbuild / Vite 8)
npm install --legacy-peer-deps

# 2. Construire le site statique dans dist/
npm run build

# 3. Connexion à Cloudflare (ouvre une page d'autorisation dans le navigateur)
npx wrangler login

# 4. Envoyer le build sur le projet Pages
npm run deploy:pages
```

Si l'étape 4 n'utilise pas le bon compte :

```powershell
npx wrangler pages deploy dist --project-name vagali-csd40 --branch main --account-id ac334d7ff22abdd762508331995d5772
```

Résultat : le site est publié sur **https://vagali-csd40.pages.dev** ; le déploiement apparaît dans le dashboard Cloudflare → Workers & Pages → `vagali-csd40` → Deployments.

## Redéployer après une modification

```powershell
npm run build
npm run deploy:pages
```

## Variante sans navigateur (token API)

1. Cloudflare dashboard → **My Profile → API Tokens** → Create Token → modèle **Cloudflare Pages → Edit** (ou Edit Workers/Pages).
2. Dans le terminal :

```powershell
$env:CLOUDFLARE_API_TOKEN="collez_le_token"
npm run deploy:pages
```

Ne commitez jamais le token dans le dépôt.

## Points importants

- Cette méthode **ne crée pas de lien avec GitHub** : aucun redéploiement automatique à un `git push`. Pour l'automatisation, utiliser plutôt la connexion **Connect to Git** du dashboard Pages (voir `README.md`).
- Le serveur Express (`server.ts`) n'est pas déployé sur Pages ; le frontend ne l'appelle pas, l'application est pleinement fonctionnelle en statique.
- Après un déploiement, si l'ancienne version reste visible : actualisation forcée `Ctrl + F5`, ou attendre 1 à 2 minutes (cache CDN).
- `npm run dev` reste la commande de test local avant envoi : site sur `http://localhost:3000`.

## Dépannage rapide

| Problème | Solution |
|---|---|
| `ERESOLVE unable to resolve dependency tree` | Ajouter `--legacy-peer-deps` à `npm install` |
| `wrangler: command not found` | Utiliser `npx wrangler …` |
| Compte Cloudflare erroné | `npx wrangler logout` puis `npx wrangler login` |
| `Project not found` | Vérifier le nom `vagali-csd40` et l'ID de compte dans l'URL du dashboard |
| `node -v` absent | Installer Node.js >= 24.12.0 puis rouvrir le terminal |
