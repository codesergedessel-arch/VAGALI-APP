# Rapport d'audit — VAGALI CSD40° (VAGALI-APP-main)

Date : 2026-12-15 · Stack : React 19 + Vite 8 + TypeScript + Tailwind v4 + Express + Supabase (serveur)

## 1. Ce que fait l'application

Application web française d'éducation à la santé autour du **nerf vague** (« Code Serge Dessel® — Livre 5 : Le Nerf Vague »). Sept modules, données principalement stockées dans `localStorage` du navigateur :

| # | Module | Contenu principal | Fichier |
|---|--------|--------------------|---------|
| 01 | `urgence` | Reset Rapide froid + soupir (< 60 s), minuteur de plongée et cycles de soupir | `src/components/ModuleUrgence.tsx` (1 057 l.) |
| 02 | `plan30` | Plan d'action 30 jours : routines matin / journée / soir, cases à cocher, notes stress/sommeil | `src/components/ModulePlan30Jours.tsx` (731 l.) |
| 03 | `vfc` | Suivi hebdomadaire de la VFC (graphiques Recharts), export PDF (jsPDF), relevés quotidiens | `src/components/ModuleSuiviVfc.tsx` (1 318 l.) |
| 04 | `preuves` | Anatomie du nerf vague, branches, états polyvagaux, preuves scientifiques, médias | `src/components/ModulePreuvesAnatomie.tsx` (643 l.) |
| 05 | `debunk` | Débunking des idées reçues, quiz, FAQ, signes d'extinction vagale | `src/components/ModuleDebunking.tsx` (611 l.) |
| 06 | `regulation` | Régulation par double attention, cohérence cardiaque, démos Wayne Cook / neuro-vasculaire | `src/components/ModuleRegulationDoubleAttention.tsx` (1 060 l.) |
| 07 | `csd360` | Présentation Code Serge Dessel®, comparatif, appel à l'achat (lien `systeme.io` par défaut) | `src/components/ModuleCodeSergeDessel.tsx` (558 l.) |

Écran d'accueil avec authentification par code (`LandingAuthPage`, `AccessModal`) ; barre latérale de modules (`TopBar`) ; mascotte de démonstration chargable (`onLoadSample`).

## 2. Architecture

- **Front (`src/`)** : `App.tsx` gère l'état global persisté (`localStorage`, clé `vagali_csd40_nerf_vague_v1`) ; contenu éditorial centralisé dans `src/data/vagusContent.ts` (~1 000 l.) ; règles d'accès dans `src/utils/accessControl.ts`.
- **Serveur (`server.ts` + `server/supabase.ts`)** : Express. En dev, sert le middleware Vite ; en production, sert `dist/`. Routes : `GET /api/health`, `GET /api/auth/session`, `GET /api/auth/verify-client`, `POST /api/supabase/admin/user-lookup` (authentification `@supabase/server`).
- **Déploiement** : `wrangler.toml` décrit un déploiement Cloudflare Pages statique (voir point bloquant B2).
- **Médias** : vidéos et images dans `public/assets/aistudio/` et `src/assets/images/`.

## 3. Vérifications effectuées (environnement Linux, Node 22)

| Vérification | Résultat |
|---|---|
| `tsc --noEmit` (`npm run lint`) | ✅ Aucune erreur de type |
| `vite build` | ✅ Build OK après correction (ci-dessous) |
| Serveur production (`NODE_ENV=production npx tsx server.ts`) | ✅ `/api/health` → 200, `/` → 200 (Supabase non configuré, normal sans `.env`) |

Correction apportée pour rendre le build reproductible : ajout de `react-is@^19.3.1` aux dépendances (`package.json`) — pair-dépendance manquante de `recharts 3` que `npm install --legacy-peer-deps` ne résolvait pas.

**Note d'installation** : `npm install` exige actuellement `--legacy-peer-deps` (conflit `esbuild` : le projet épingle `esbuild@^0.25.0` quand Vite 8 attend `^0.27.0 || ^0.28.0`). `bun install` échouait en environnement filtré (résolution des paquets impossible).

## 4. Constats prioritaires

### P0 — Sécurité de la monétisation (à corriger avant mise en production)

1. **Toute la logique d'accès est validée côté navigateur** (`src/utils/accessControl.ts`) :
   - Codes acheteur en dur dans le bundle : `DESSEL-NV47`, `CSD-LNV26`, `CDS-LNV26` (variante par faute de frappe aussi acceptée), et les 5 codes testeurs `SDAFREE1`…`SDAFREE5` (`accessControl.ts:3-11`).
   - `generateAccessCode('lifetime')` fabrique un code `VAGFULL-XXXX-CC` immédiatement valide : l'algorithme de somme de contrôle (`computeChecksum`, lignes 19-28) est public et exécutable dans la console du navigateur. N'importe quel visiteur peut générer un code « accès complet définitif ».
   - L'objet `accessSession` (tier, date d'expiration) est écrit dans `localStorage` et éditable à la main (mode développeur → `localStorage` → tier `lifetime`, `expiresAt: null`).
   - **Le serveur n'est pas branché** : aucune route `/api/auth/*` n'est appelée depuis `src/` (aucun import de `@supabase/supabase-js` dans le code frontal) ; les routes Express existent donc sans être utilisées.
   - Correctif recommandé : validation des codes par un endpoint serveur (`POST /api/access/redeem`) adossé à Supabase (table des codes, état `used`/`expires_at`) ; session émise en cookie HTTP-only ou JWT signé ; retrait des codes constants et de `generateAccessCode` du bundle client ; émission des codes après paiement (webhook Systeme.io) ; retrait de la variante `CDS-LNV26`.

2. **`wrangler.toml` incompatible avec `server.ts`** : Cloudflare Pages ne peut pas exécuter un serveur Express/Node. Ou bien l'hébergement est Node (Cloud Run, Render, Fly.io, VPS) et on garde `server.ts`, ou bien on ne déploie que `dist/` en statique et on supprime les routes API (alors la monétisation doit être gérée autrement, ex. accès par lien signé).

### P1 — Qualité technique

3. **Dépendances mortes ou inutiles** (non importées dans le code source) :
   - `@google/genai` : aucun appel (`metadata.json` annonce pourtant une capacité Gemini) ;
   - `@supabase/supabase-js` : absent du front ;
   - `motion` : aucun `import 'motion'` (les occurrences sont des classes CSS `prefers-reduced-motion`) ;
   - `shadcn` : outil CLI, ne doit pas figurer dans `dependencies` runtime ;
   - `autoprefixer` : inutile avec Tailwind CSS v4 ;
   - Composants morts : `src/components/AccessGate.tsx` (244 l., jamais importé), `components/ui/button.tsx` (jamais importé ; seul `components/ui/accordion.tsx` est utilisé, par `ModuleDebunking`).

4. **Poids du bundle** : `index-*.js` ≈ 1,42 Mo (gzip ≈ 419 Ko), aucun code-splitting. Recharts et jsPDF/html2canvas ne devraient être chargés que dans le module VFC (import dynamique `await import(...)`).

5. **Script `start` non fonctionnel tel quel** : `"start": "node server.ts"` exécute du TypeScript sans `tsx` ; prévoir `"start": "tsx server.ts"` (ou lancement Node avec strip-types validé) et documenter `npm run dev` / build production.

6. **`vite.config.ts`** : usage de `__dirname` dans un package `"type": "module"` → avertissement au build ; remplacer par `import.meta.dirname`.

7. **Aucun README**, pas de fichier `.env` (seul `.env.example`) ; `GEMINI_API_KEY` documenté mais sans code appelant.

8. **Données utilisateur isolées sur l'appareil** : profil, relevés VFC et plan 30 jours vivent dans `localStorage` (aucune synchronisation, perte en cas de vidange de navigateur, pas de multi-appareil). Si Supabase est activé, prévoir la persistance serveur des entrées.

### P2 — Robustesse et détails

9. Alignement des versions `esbuild` / Vite 8 pour supprimer l'erreur ERESOLVE (ou figurer le lockfile utilisé par Bun).
10. `GET /api/health` expose publiquement l'état de configuration Supabase (mineur ; restreindre en production).
11. Aucun test automatisé, aucun linter ESLint (seul `tsc --noEmit`).
12. Vérification à mener côté contenu : les allégations des modules « preuves » et « débunking » méritent une relecture scientifique et juridique (mention de non-avis médical déjà présente dans le pied de page — bonne chose).

## 5. Lancement local (commande corrigée)

```bash
npm install --legacy-peer-deps
npm run dev                # http://localhost:3000 (tsx + Vite, mode développement)

# Build de production :
npm run build
NODE_ENV=production npx tsx server.ts
```

Variables d'environnement attendues (`.env`, voir `.env.example`) : `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWKS_URL`, `APP_URL` (CORS), `PORT`. `GEMINI_API_KEY` : sans effet dans le code actuel.

## 6. Recommandation de plan d'action

1. **Sécuriser l'accès payant** (P0-1) avant toute commercialisation : codes validés serveur, retrait des constantes et du générateur côté client.
2. **Trancher le choix d'hébergement** (P0-2) : Node avec API, ou statique pur.
3. **Nettoyer** dépendances et composants morts (P1-3), corriger le script `start` et `vite.config.ts` (P1-5/6), ajouter un README.
4. **Performance** : import dynamique Recharts/jsPDF, mesures de préchargement (P1-4).
5. Brancher Supabase pour la persistance des données et la gestion des comptes si un usage multi-appareil est visé (P1-8).
