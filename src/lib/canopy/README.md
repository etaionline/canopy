# Canopy frontend engine

Session + projections. The dump compiler itself is Rust (`code/backend/canopy-parse`). This folder talks to it.

```
rust-engine.ts  → WASM parse_dump → FileNode
store.ts        → session (baskets, tags, isolate, filters)
graph.ts        → force-graph nodes/links
scripts.ts      → stage.sh / restore.sh
pdf.ts          → briefing
```

`parse.ts` and `tree.ts` are the TypeScript fallback, same grammar, used only if WASM fails.

Do not hand-edit `wasm/`. Rebuild with `npm run wasm:build`.
