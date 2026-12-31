# MiniMax handoff

You are building Canopy on infra that can run a real backend. This repo is the **spec plus a working web studio**. Steal the engine, not the host.

## Read in this order

1. [../vision/manifesto.md](../vision/manifesto.md)
2. [../vision/concepts.md](../vision/concepts.md)
3. [../vision/workflow.md](../vision/workflow.md)
4. [../conversations/gemini.md](../conversations/gemini.md) — native / WASM split, elastic bags
5. [../conversations/grok.md](../conversations/grok.md) — what shipped, what was corrected
6. [../technical/safety.md](../technical/safety.md) — non-negotiable
7. [../technical/parser.md](../technical/parser.md) — JSON contract
8. [../technical/roadmap.md](../technical/roadmap.md) — what you are for

## What to take as-is

- **`code/backend/canopy-parse`**. Link it. Keep `parse_dump` JSON stable so a dump sorted here and a dump sorted in your shell agree.
- The **session object**: tree + assignments + tags + isolate stack + virtual folders. Port the shape from `src/lib/canopy/store.ts` and `types.ts`.
- **Script text** from `src/lib/canopy/scripts.ts`. Stage and restore should stay boring bash: `set -euo pipefail`, `mv -n`, manifest, no `rm`.
- **Safety copy.** Warnings, soak notes, tombstone. Do not get clever.

## What to replace

- The Vite / TanStack / React host. It exists so this preview can run. Your UI can be Svelte (Gemini) or whatever native shell you chose.
- `3d-force-graph` as the *final* workbench. It is the correct **web** graph. The specified native view is floating elastic bags, gesture throw-into-buckets, fading edge rails, blob geometry from content.
- WASM, if you are native. Call the crate directly.

## What not to “improve”

- Do not add a delete script.
- Do not auto-SSH and run stage.
- Do not require a round-trip of `du` commands inside the UI. One dump in.
- Do not hide system paths without a toggle — the toggle is the feature.
- Do not make `/usr` impossible to throw out. Make it loud.

## Suggested first native milestone

A window that:

1. Opens a dump file.
2. Shows the tree as a graph **or** bags (graph is fine for milestone 1).
3. Arms Throw out / Relocate.
4. Writes `stage.sh` and `restore.sh` next to the dump.

When that works, build the workbench. The web studio is the reference for basket behaviour and copy.

## Contact with this web studio

Keep the JSON inventory schema aligned. A user should be able to sort in the browser, export JSON, and finish in your app — or the other way — without a translator.
