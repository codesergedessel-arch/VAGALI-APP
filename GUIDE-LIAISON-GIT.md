# Liaison GitHub ↔ Cloudflare Pages — projet `vagali-csd40`

## État constaté dans le dashboard

- Projet **`vagali-csd40`** (`vagali-csd40.pages.dev`) : **« Aucune connexion Git »** — les déploiements sont des envois manuels (Wrangler / upload direct).
- Modèle à suivre dans le même compte : **`chironutrition40`** connecté au dépôt `sergedesselacademy-oss/chironutrition40` (badge de répo sur la carte).

Une fois la connexion établie : chaque `git push` sur `main` déclenche un build automatique Cloudflare et met à jour `vagali-csd40.pages.dev`.

## Prérequis — le code du dépôt doit contenir les correctifs de build

Le dépôt `codesergedessel-arch/VAGALI-APP` contient encore la version d'origine. Un build Cloudflare échouerait sur :

- l'absence de `package-lock.json` et de `.npmrc` (conflit `esbuild` / Vite 8, `ERESOLVE`) ;
- la dépendance manquante `react-is` (requise par Recharts au build).

La version corrigée est prête localement (`package.json`, `package-lock.json`, `.npmrc`, guides). Deux façons de la pousser :

**Voie 1 — depuis cet environnement :** fournir un Personal Access Token GitHub (scope `repo`) ; le commit est poussé automatiquement.

**Voie 2 — depuis le PC**, après avoir extrait le zip de projet à jour :

```powershell
cd "<dossier extrait du zip à jour>"
git init
git add .
git commit -m "Build Pages : lockfile npm, .npmrc, react-is, guides de déploiement"
git branch -M main
git remote add origin https://github.com/codesergedessel-arch/VAGALI-APP.git
git pull origin main --rebase --allow-unrelated-histories
git push -u origin main
```

En cas de conflit sur `package.json` ou `.gitignore`, conserver la version du dossier à jour (lockfile, `.npmrc`, `react-is`).

## Étape 1 — connexion dans le dashboard Cloudflare

1. **Workers et Pages** → cliquer sur la carte **`vagali-csd40`**.
2. Onglet **Settings** → **Builds and deployments** (Builds et déploiements) → **Connect to Git** (Associer un dépôt Git).
3. Autoriser l'application Cloudflare sur GitHub puis sélectionner `codesergedessel-arch/VAGALI-APP`.
   - Si le dépôt n'apparaît pas : installer l'accès de l'application Cloudflare sur ce compte/dépôt pendant le flux de connexion.
4. Paramètres de build :

   | Champ | Valeur |
   |---|---|
   | Production branch | `main` |
   | Framework preset | `None` |
   | Build command | `npm run build` |
   | Build output directory | `dist` |
   | Root directory | `/` |
   | Variable d'environnement | `NODE_VERSION` = `24.12.0` |

5. **Save and Deploy** (ou *Save configuration* puis premier déploiement).
6. Suivre l'exécution dans l'onglet **Deployments** ; l'ancien déploiement direct reste servi tant que le premier build Git n'a pas réussi (pas de coupure).

## Fonctionnement après connexion

- Mise à jour : `git push origin main`.
- Chaque Pull Request reçoit un déploiement de prévisualisation.
- Domaine personnalisé : onglet **Custom domains** du projet.

## Dépannage

| Symptôme au build | Correction |
|---|---|
| `ERESOLVE unable to resolve dependency tree` | Vérifier que `.npmrc` et `package-lock.json` sont sur `main` ; sinon ajouter la variable `NPM_FLAGS` = `--legacy-peer-deps` |
| `failed to resolve import "react-is"` | `react-is` doit figurer dans `dependencies` (corrigé dans la version à jour) |
| Dépôt absent de la liste GitHub | Installer l'application Cloudflare GitHub sur le compte `codesergedessel-arch` |
| Build vert mais page inchangée | Actualisation forcée `Ctrl + F5` ; cache CDN de 1 à 2 minutes |
| `Project not found` | Nom du projet : `vagali-csd40` ; compte `ac334d7ff22abdd762508331995d5772` |
