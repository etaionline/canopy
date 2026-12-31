# Start here (builders)

You are looking at a product repo that also happens to run as a Vite app.

## Run

```bash
npm install
npm run dev
```

Open the preview. Click **Home folder**. You should see a 3D graph and a header like `4.0 GB · 47 rows · rust`.

If the badge says `ts`, WASM did not load — the TypeScript parser is covering. Check the console, then `npm run wasm:build`.

## Rebuild the engine

```bash
rustup target add wasm32-unknown-unknown   # once
cargo install wasm-bindgen-cli --version 0.2.127
npm run wasm:build
```

## Tests worth running

```bash
cd code/backend/canopy-parse && cargo test
npx tsc --noEmit
```

Parser round-trip:

```bash
cd code/backend/canopy-parse
printf '0 2026-07-31 20:56 /tmp/a\n128 2026-03-05 09:46 /tmp/a/b\n' | cargo run --quiet
```

## Where to edit what

| Change | Files |
|---|---|
| Parse / tree / heuristics in the engine | `code/backend/canopy-parse/src/lib.rs` then `npm run wasm:build` |
| WASM bridge, fallback | `src/lib/canopy/rust-engine.ts`, `parse.ts`, `tree.ts` |
| Baskets, ingest, isolate | `src/lib/canopy/store.ts` |
| Graph projection | `src/lib/canopy/graph.ts` |
| Graph view | `src/components/workbench.tsx` |
| Other views | `src/components/{timeline,map,catalog}-view.tsx`, `checkout.tsx` |
| Scripts | `src/lib/canopy/scripts.ts` |
| PDF | `src/lib/canopy/pdf.ts` |
| Samples / commands | `src/lib/canopy/samples.ts` |
| Visual language | `src/styles.css` |
| Routes (leave them thin) | `src/routes/index.tsx` → `<App />` |

Do not dump product logic into `src/routes`. Do not generate delete scripts. Do not point the graph at the whole tree at once — always a focus hub + children.

## Host files you should mostly ignore

`src/lib/auth`, `src/lib/app-data`, `src/lib/db.ts`, `migrations/`, `server/`, `scripts/grok-*.mjs` — preview-host scaffolding, not Canopy.
