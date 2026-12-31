# Roadmap

What is real today, what the conversations still owe the object.

## Done (web studio)

- Dump ingest (GNU time, human, bare, Mac stat)
- Rust parser → WASM, TS fallback
- 3D force graph as the home view
- Treemap, timeline lens, catalog, checkout
- Baskets Maybe / Throw out / Relocate / Keep
- Gathering, virtual folders, tags, isolate
- Exclude system, kind scan, search
- JSON, PDF, stage.sh, restore.sh
- System/secret/data warnings
- Brand (void, teal, gold, Fraunces)

## Specified, not this renderer

These are **product**, not polish. They belong on the native workbench unless someone ports them here.

| Item | Source | Notes |
|---|---|---|
| Elastic-bag meshes | Gemini + Grok | Folder envelope deforms with buried mass |
| Gesture 3D (pinch, 3D scroll, throw into buckets) | Grok | Web has orbit + click; not spatial throwing |
| Fading edge sidebars | Grok | Tree/inspector collapse on small screens; not summon-from-edge |
| Blob geometry from content (not spheres) | Gemini | Force-graph uses spheres by design |
| Timeline as the second *spatial* mode | Gemini | Canvas lens exists; not a 3D scrub tunnel |
| Native shell (Tauri / similar) | Gemini | Same Rust crate, no WASM required |
| Svelte UI | Gemini | This repo is React because of the web host |

## Deliberately out

- In-app delete.
- Live watch of the disk (`watch du`).
- Cloud sync of dumps (dumps are local and can contain paths to secrets).
- Auto-running stage.sh.

## Suggested native order

1. Link `canopy-parse` as an `rlib`. Keep the JSON contract.
2. Reuse the session object (baskets, tags, isolate) — port the Zustand shape, not the graph library.
3. Workbench renderer (Bevy or Three in a desktop webview) with elastic bags.
4. Same export scripts, byte-for-byte if possible, so a dump sorted in the web studio and a dump sorted native produce the same bash.
