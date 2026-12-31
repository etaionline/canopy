# Codebase map

```
.
├── README.md                 front door
├── docs/                     why, what, how — start at docs/README.md
├── public/                   brand + static (og, favicon, PWA chrome)
│   └── brand/                copies of the identity stills
├── code/
│   ├── README.md
│   ├── backend/
│   │   └── canopy-parse/     Rust engine (crate + CLI)
│   └── frontend -> ../src    the live UI
├── src/                      Vite / TanStack entry (must stay here)
│   ├── README.md
│   ├── routes/               index → <App />
│   ├── components/           UI
│   └── lib/canopy/           session, graph, scripts, WASM glue
├── scripts/build-wasm.sh     crate → src/lib/canopy/wasm
└── screenshots/              host smoke shots (product shots also in docs/gallery)
```

## Frontend modules (`src/lib/canopy`)

| File | Job |
|---|---|
| `types.ts` | FileNode, baskets, kinds, warnings |
| `rust-engine.ts` | Load WASM, call `parse_dump`, fall back to TS |
| `parse.ts` | TS line parser (fallback) |
| `tree.ts` | TS tree builder (fallback) |
| `store.ts` | Zustand session |
| `filter.ts` | exclude-system, kinds, search |
| `graph.ts` | Tree → force-graph nodes/links |
| `heuristics.ts` | walk, hog, suggest tags, parentPath |
| `scripts.ts` | stage / restore / review / quarantine path |
| `pdf.ts` | briefing |
| `samples.ts` | three teaching dumps + command strings |
| `format.ts` | bytes, dates, session stamp |
| `wasm/` | generated glue + `.wasm` (do not hand-edit) |

## Frontend UI (`src/components`)

| File | Job |
|---|---|
| `app.tsx` | Ingest or Shell |
| `ingest.tsx` | Drop zone, commands, samples |
| `hero-graph.tsx` | Background graph on the ingest screen |
| `shell.tsx` | Chrome, view switch, HUD |
| `workbench.tsx` | 3D force graph + HUD + gathering bar |
| `folder-tree.tsx` | Left tree |
| `inspector.tsx` | Right inspector |
| `baskets.tsx` | Dock |
| `context-menu.tsx` | Right-click |
| `timeline-view.tsx` | Lens scrub |
| `map-view.tsx` | Treemap |
| `catalog-view.tsx` | Table |
| `checkout.tsx` | Counter + exports |
| `volume-view.tsx` | Legacy R3F bags (kept, not the home view) |
| `ui/` | Button, badge |

## Backend (`code/backend/canopy-parse`)

| File | Job |
|---|---|
| `src/lib.rs` | parse, tree, heuristics, `parse_dump` |
| `src/main.rs` | stdin JSON CLI |
| `Cargo.toml` | `cdylib` + `rlib`, wasm-bindgen `=0.2.127` |
