# Iconique

A **shadcn registry of icons**: every icon (and every pack of icons) installs into any React repository with the
shadcn CLI, as code you own — a self-contained component with its SVG inline, not an npm dependency.

```sh
npx shadcn add @iconique/star                 # one icon → components/icons/star.tsx
npx shadcn add @iconique/pack-assistant-pme   # a pack → all its icons
```

Iconique first serves [Octogone](https://github.com/Graciasjr/octogone-v1): its Icons window offers Iconique's icons
next to Lucide's, and its export installs the ones a design uses.

> **Status — V0.1 lot A:** the app shell, the Worker and the shared database. The SVG pipeline, the catalog and the
> registry routes come next.

## What Octogone reads

- `GET /api/catalog.json`: every icon with its latest version (normalized SVG, style, stroke width, component name,
  tags, aliases, deprecation) and the packs (their icons by name).
- `GET /api/versions/<name>/<n>.json`: one version's drawing (never changes): Octogone draws the version an icon
  placed in a design keeps.
- Installing: `npx shadcn add <origin>/r/versions/<name>/<n>.json` (Octogone's export pins the version).

## Stack

- Vite, React 19, TypeScript, Tailwind CSS v4, shadcn/ui — the same as Octogone.
- A **Cloudflare Worker** ([`worker/`](./worker)) serves the registry (`/r/…`, read by the shadcn CLI) and the API
  (`/api/…`); every other path is the app's static assets ([`wrangler.jsonc`](./wrangler.jsonc)). In development,
  `@cloudflare/vite-plugin` runs the Worker inside Vite: one server for both.
- **PocketBase: Octogone's instance.** Same accounts and Google sign-in; Iconique's collections are `iconique_*`.
  Their schema, hooks and access rules live in
  [octogone-cloud/pocketbase](https://github.com/Graciasjr/octogone-cloud/tree/main/pocketbase) (the one place where
  the shared database changes).

## Develop

Iconique uses `octogone-cloud` (the shared PocketBase's schema and launcher), cloned next to this repository
(`../octogone-cloud`), or set `OCTOGONE_CLOUD_DIR`. Its PocketBase binary must be in place (see its
`pocketbase/README.md`).

```sh
npm install
npm run pb       # the shared PocketBase, http://127.0.0.1:8090 (same local data as octogone-cloud's `pnpm pb`)
npm run dev      # the app and the Worker, http://localhost:5175
```

`VITE_POCKETBASE_URL` (`.env.local`) points the app at another PocketBase; the Worker's `POCKETBASE_URL` is in
[`wrangler.jsonc`](./wrangler.jsonc).

**Becoming an editor** (publishing icons): sign in once with Google, then in the PocketBase dashboard
(http://127.0.0.1:8090/_/) add a record to `iconique_editors` with your account. Accounts can't make themselves
editors.

npm's automatic peer installation is off ([`.npmrc`](./.npmrc)): it crashes on this dependency tree. Every peer the
project needs is a direct dependency.

## Test

```sh
npm test            # unit tests (Vitest)
npm run test:e2e    # end-to-end (Playwright): a fresh PocketBase with the shared schema (port 8096) and Vite (5197)
npm run lint
npm run build
```

## Deploy

```sh
npm run deploy      # build, then `wrangler deploy` (Worker `iconique`)
```

Set `VITE_POCKETBASE_URL` (build) and `POCKETBASE_URL` (Worker variable) to the PocketHost instance. The
`iconique_*` collections reach it with octogone-cloud's migrations.
