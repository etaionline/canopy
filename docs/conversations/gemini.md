# Gemini session — architecture and native vision

This is the design room that happened before the web studio was built. It set the long-term shape. The Grok session then had to make something that could be used *now* in a browser.

## What was asked

A tool that takes the output of `du -a` (and richer variants with dates) and becomes an intuitive visualizer: what consumes space, what is important, what is noise, what can be ignored. Tag files. Regroup them. Export JSON, PDF, and **scripts that feed back into the terminal**.

Visual language: mind map, standard GUI browsing, disk-space viz, and a **3D workbench**.

## What Gemini proposed

- **Two skins, one core.** Native desktop (Tauri / similar, Rust) for the real workbench. Web for dumps you already have: Rust compiled to **WASM**, UI in Svelte.
- **Workbench.** Floating groups, connecting lines, buckets you throw things into, 3D scroll, gesture navigation. Files are not spheres — they are **blobs** whose geometry comes from content. Size = scale. Type = colour. Clustering = directories. Double-tap to expand or collapse.
- **Elastic bags.** A folder is an envelope. If everything inside is uniform, the bag is calm. If a giant is buried, the bag deforms so you never miss it from the top view. Nested bags: `{ } > [ ]`.
- **Buckets.** Quarantine (move to staging), Move (assign destination), Favourites, Tags. Sidebars fade until the screen edge summons them. Tags can carry glyphs / small images.
- **Timeline (added mid-session).** Files as shapes in a line you scrub. Lens width is adjustable. Colour-coded scrub bar with kind dashes; tags glow brighter.
- **Checkout.** Confirm bucket contents. Isolate a section and start over. Organize and rename.
- **Guided ingest.** The app shows the `du` / `find` command. You run it. You feed the output back. Recommended path: **full dump once**, not a chat with the terminal.
- **Safety.** No generated delete scripts. Move, rest, review, then an atomic `rm` of the quarantine folder you type yourself. System files warn at increasing severity; they do not lock you out. Reverse-flow restore script. PDF “good luck” note if you check out paths that could brick the system.
- **Filters.** Exclude system files. Kind scan checkboxes.
- **Dates.** GNU `du --time`. macOS BSD `du` cannot; use `find` + `stat`. Parser must accept the sample lines from a Linux VPS (`/usr/src/linux-headers/…` zero-byte kconfig files) and a Mac SDK dump (`CommandLineTools` `.tbd` files).

## Samples that shaped the parser

Linux:

```
0 2026-07-31 20:56 /usr/src/linux-headers-6.8.0-138-generic/include/config/MLX4_EN
```

macOS:

```
128 2026-03-05 09:46 /Library/Developer/CommandLineTools/SDKs/MacOSX15.5.sdk/System/Library/PrivateFrameworks/Reveal.framework
386 2025-04-19 03:18 …/Reveal.framework/Versions/A/Reveal.tbd
```

Those dumps are why **exclude system**, **zero-byte sparks**, and **kind filters** exist. Kernel headers and SDK trees look like a universe of nothing until you hide them.

## What this session did *not* build

It did not produce the running web app. It produced the contract: objects, safety, ingest, elastic-bag geometry, timeline lens.

The web studio (Grok) implements the contract with a force-graph instead of elastic bags, React instead of Svelte, and WASM instead of a native sidecar. The Rust crate is already the engine of record so MiniMax does not have to reinvent parsing.
