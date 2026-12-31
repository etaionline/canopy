# Grok session — the working studio

This is the room where Canopy became a thing you can click.

## Arc

1. **Discuss first.** Original ask: ingest `du -a`, visualize, tag, export JSON / PDF / scripts. Do not build until the plan is solid.
2. **Safety and 3D.** Dates in `du`. Scripts move then rest then review; delete is atomic and manual. Workbench: floating blobs, buckets, fading sidebars, checkout, isolate, guided ingest, full dump once.
3. **Timeline + samples + elastic bags.** Alternate view: scrub a timeline with a lens. Parser must eat the Linux headers dump and the Mac SDK dump. Reverse script. Exclude system. Kind scan. Folders as elastic bags so buried giants show.
4. **Go.** Web studio built: ingest, volume (then R3F bags), timeline, treemap, catalog, checkout, PDF, scripts.
5. **The 3D view was the wrong 3D.** R3F “metallic bags in a void” looked like a sculpture. The user wanted a **3D graph**: bubbles, connecting lines, the disk as a network you fly. Force-graph replaced the bags as the main view. Treemap stays as a spare map.
6. **Hands, not chrome.** Inspector was a tiny column. Checkout felt like a form. Language was “quarantine / move / favourites.” Replaced with **Maybe / Throw out / Relocate / Keep**, a gathering tray, virtual folders you invent, a big inspector, checkout as a counter. Arm a basket, click the graph.
7. **Rust.** The Gemini plan said the backend is Rust. The first web parser was TypeScript. It is now **Rust compiled to WASM**, with TypeScript only as a fallback. The header badge reads `rust` when the engine is alive.

## Decisions that stuck

| Decision | Why |
|---|---|
| Browser never touches the disk | Canopy is a thinking surface. The shell is the hand. |
| No delete script file | You type `rm -rf` on one folder after `ls`. |
| `mv -n` in stage/restore | No clobber. Safe to run twice. |
| Graph is the home view | “Like a 3D graph” was the actual ask, not “like a planet.” |
| Treemap is extra | Still useful for area. Not the face. |
| Four baskets, user-named Relocate/Keep | Matches how you actually sort a table. |
| Gathering | Multi-select, then dump into a basket. Faster than one-by-one. |
| Virtual folders | Relocate targets you invent in the session (Documents, Pictures, Archive…). |
| Full dump once | No interactive `du` round-trip. |
| Rust engine | Spec said so; large dumps belong off the JS thread. |
| System warnings, not locks | You can still throw `/usr` — the PDF will not be kind. |

## What shipped in the web studio

- Ingest with copyable GNU / Mac commands, drop zone, three samples (home, VPS, recovered drive).
- 3D force graph (3d-force-graph / Three), folder tree, inspector, basket dock, gathering, context menu.
- Treemap, timeline lens, catalog table, checkout counter.
- JSON, PDF (jsPDF), `stage.sh`, `restore.sh`, review commands, copy-paste `rm` of quarantine.
- Rust crate `canopy-parse` → WASM. Badge: `N rows · rust`.

## Open on purpose

Elastic-bag geometry, gesture-first 3D workbench, fading edge sidebars, blob-from-content meshes — specified, not the current web renderer. They belong on the native track. See [../technical/roadmap.md](../technical/roadmap.md).
