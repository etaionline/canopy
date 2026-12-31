# Architecture

Two processes of mind, one product.

```
┌─────────────────────────────────────────────────────────────┐
│  You, in a shell                                             │
│    du / find / stat  →  dump.txt                             │
└───────────────────────────────┬─────────────────────────────┘
                                │ drop / paste
┌───────────────────────────────▼─────────────────────────────┐
│  Web studio (this repo)                                      │
│    ingest  →  Rust WASM parse_dump  →  FileNode tree         │
│            →  Zustand store                                  │
│            →  graph | treemap | timeline | catalog | checkout│
│            →  JSON / PDF / stage.sh / restore.sh             │
└───────────────────────────────┬─────────────────────────────┘
                                │ you copy scripts
┌───────────────────────────────▼─────────────────────────────┐
│  The same machine the dump came from                         │
│    bash stage.sh  →  soak  →  restore.sh  or  rm quarantine  │
└─────────────────────────────────────────────────────────────┘
```

## Layers

| Layer | Where | Job |
|---|---|---|
| Parser / tree compiler | `code/backend/canopy-parse` (Rust → WASM) | Text → entries → tree with kind, warning, noise |
| Session state | `src/lib/canopy/store.ts` | Focus, baskets, tags, isolate, filters |
| Graph projection | `src/lib/canopy/graph.ts` | Tree + filters → nodes/links for 3d-force-graph |
| Views | `src/components/*` | Graph, treemap, timeline, catalog, checkout |
| Scripts / PDF | `src/lib/canopy/scripts.ts`, `pdf.ts` | What leaves the browser |
| Host shell | `src/routes`, `src/router.tsx`, Vite | Preview / deploy. Not product logic. |

TypeScript `parse.ts` + `tree.ts` remain as a **fallback** if WASM fails to load.

## Why WASM, not a server

The dump never needs to leave the machine that opened the page. A Rust HTTP sidecar would imply a server, CORS, and a place to put the binary. WASM is the backend that still fits in a static web app.

The native track can link the same crate as an `rlib` and skip WASM.

## Data flow (ingest)

```
text
  → canopy_parse::parse_dump  (wasm)
  → { engine, entries, skipped, hasTimes, guessedUnit, root }
  → autoTagTree (JS heuristics on the Rust tree)
  → store.root
  → Shell
```

Unit guess: bytes vs 1024-blocks vs 512-blocks, from medians and “directory-looking” sizes (64/96/128…). Override exists in the store.

## What must not happen

- Fetching local paths from the browser.
- Generating `rm` of user files (quarantine `rm` is displayed, not downloaded as the action script).
- Running stage.sh inside the app.
