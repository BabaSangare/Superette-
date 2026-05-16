# Superette Pro

Application de gestion de superette (convenience store) complète, en français, avec tableau de bord, caisse (POS), gestion de stock, ventes, fournisseurs, commandes et rapports.

## Lancer en local (développement)

### Prérequis

- **Node.js 20+** — https://nodejs.org
- **pnpm 9+** — `npm install -g pnpm`
- **PostgreSQL 14+** — https://www.postgresql.org/download

### 1. Cloner / télécharger le projet

```bash
git clone <url-du-repo>
cd superette-pro
```

### 2. Configurer les variables d'environnement

```bash
cp .env.example .env
```

Éditez `.env` et remplissez :

```env
DATABASE_URL=postgresql://user:password@localhost:5432/superette
SESSION_SECRET=une-longue-chaine-aleatoire-ici
```

> Pour créer la base : `createdb superette` (ou via pgAdmin)

### 3. Adapter pnpm-workspace.yaml pour votre OS

Dans `pnpm-workspace.yaml`, les overrides excluent les binaires non-Linux pour réduire la taille sur le serveur Replit. **Sur macOS ou Windows**, supprimez ou commentez les blocs `overrides` pour `esbuild`, `rollup`, `lightningcss`, `@tailwindcss/oxide`.

### 4. Installer les dépendances

```bash
pnpm install
```

### 5. Créer les tables (migration)

```bash
pnpm db:push
```

### 6. Peupler la base (seed)

```bash
pnpm db:seed
```

Crée 24 produits, 4 fournisseurs, 5 clients, 19 ventes, 3 commandes fournisseurs et les 3 utilisateurs de démo.

### 7. Démarrer l'application

**Terminal 1 — API :**

```bash
pnpm dev:api
# Serveur disponible sur http://localhost:8080/api
```

**Terminal 2 — Frontend :**

```bash
pnpm dev:web
# App disponible sur http://localhost:5173
```

> Le frontend proxifie automatiquement les appels `/api` vers `http://localhost:8080`.

### Identifiants de démo

| Email | Mot de passe | Rôle |
|-------|-------------|------|
| admin@superette.com | admin123 | Admin |
| manager@superette.com | admin123 | Manager |
| caisse@superette.com | admin123 | Caissier |

---

## Run & Operate (Replit)

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/superette run dev` — run the frontend (port varies)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5 (port 8080, base path `/api`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite + Tailwind CSS v4 + shadcn/ui + TanStack Query

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI 3.0 spec (source of truth for all endpoints)
- `lib/api-client-react/src/generated/` — Generated hooks + Zod schemas (from Orval codegen)
- `lib/db/src/schema/` — Drizzle ORM schema files (one file per entity)
- `artifacts/api-server/src/routes/` — Express route handlers
- `artifacts/api-server/src/middlewares/auth.ts` — JWT middleware (`authenticate`, `signToken`)
- `artifacts/superette/src/` — React frontend
  - `pages/` — All page components (dashboard, pos, products, categories, inventory, sales, suppliers, purchase-orders, customers, users, reports, settings)
  - `components/layout.tsx` — Sidebar navigation + layout wrapper
  - `lib/auth.tsx` — AuthProvider + useAuth hook (JWT from localStorage)

## Architecture decisions

- **Contract-first API**: OpenAPI spec → Orval codegen → typed React Query hooks. Never call the API directly.
- **JWT in localStorage**: Bearer token attached via `setAuthTokenGetter(() => localStorage.getItem("token"))` in `main.tsx`.
- **Auth redirect in provider**: `AuthProvider` redirects to `/login` when no token is present. `ProtectedRoute` in App.tsx waits for user to load.
- **Flat route handlers**: Each resource has its own `routes/xxx.ts` file, all registered in `routes/index.ts`.
- **Decimal fields as floats**: PostgreSQL `numeric` fields are always `parseFloat()`-d before sending in API responses.

## Product

- **Tableau de bord**: CA du jour/mois, produits en stock, alertes stock bas, graphique 30 jours, top produits
- **Caisse (POS)**: Recherche produit, panier, 3 modes de paiement (espèces/carte/mobile), rendu monnaie
- **Produits**: CRUD complet avec catégorie, prix achat/vente, stock, code-barres, historique de mouvements
- **Inventaire**: Valeur stock, mouvements (entrée/sortie/ajustement)
- **Ventes**: Historique filtrable, détail de vente, annulation avec restauration de stock
- **Fournisseurs & Commandes**: CRUD fournisseurs, commandes d'achat avec réception (mise à jour stock)
- **Clients**: CRUD, association aux ventes
- **Utilisateurs**: Gestion rôles (admin/manager/caissier), activation/désactivation
- **Rapports**: CA par période, valeur d'inventaire

## Root scripts

| Commande | Description |
|----------|-------------|
| `pnpm dev:api` | Démarre l'API sur le port 8080 |
| `pnpm dev:web` | Démarre le frontend sur le port 5173 |
| `pnpm db:push` | Applique le schéma Drizzle sur la base |
| `pnpm db:seed` | Peuple la base avec des données de démo |
| `pnpm typecheck` | Vérifie les types sur tout le workspace |
| `pnpm build` | Build complet (typecheck + build) |

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Orval-generated hooks with TanStack Query v5 require `as any` cast when passing `{ enabled }` without `queryKey`
- `total`, `sellingPrice`, `costPrice` are PostgreSQL `numeric` — always `parseFloat()` before sending in API responses
- `SESSION_SECRET` env var required for JWT signing; defaults to `"dev-secret"` if missing (dev only)
- On macOS/Windows, remove the esbuild/rollup/lightningcss platform overrides from `pnpm-workspace.yaml`

## User preferences

- App en français (UI labels, form fields, toast messages)
- Currency: CFA francs
- Green theme (`--primary: 154 60% 35%`)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
