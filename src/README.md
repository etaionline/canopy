# Frontend (live)

This directory is the running web app. It is also `code/frontend`.

Product logic is almost entirely:

- `lib/canopy/` — engine bridge, store, graph, scripts
- `components/` — ingest, workbench, baskets, views, checkout

`routes/index.tsx` only mounts `<App />`. Leave it thin.

Host-only (ignore unless you are the preview): `lib/auth`, `lib/app-data`, `lib/db.ts`.

Read [../docs/builders/codebase-map.md](../docs/builders/codebase-map.md) before editing.
