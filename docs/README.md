# Canopy documentation

Read top-down. Each folder is a layer: why, then what was said, then what it does, then how it is built.

```
docs/
  vision/           why this exists, the objects, the ritual
  conversations/    the design record (Grok session + Gemini session)
  discussion/       the full retained chat, the Gemini paste, build logs
  product/          what a person actually does in the app
  technical/        architecture, parser, safety, roadmap
  builders/         how to work on it, file map, MiniMax handoff
  gallery/          screenshots of the current web build
```

## Start with one of these

| If you want… | Open |
|---|---|
| The idea in one sitting | [vision/manifesto.md](vision/manifesto.md) |
| Names of things (blobs, baskets, soak) | [vision/concepts.md](vision/concepts.md) |
| The exact user ritual | [vision/workflow.md](vision/workflow.md) |
| What was decided, and why | [conversations/README.md](conversations/README.md) |
| How the code is laid out | [builders/codebase-map.md](builders/codebase-map.md) |
| Native / MiniMax next step | [builders/minimax.md](builders/minimax.md) |

## Product in one paragraph

Canopy ingests a text snapshot of a disk (`du -a --time`, or macOS `find` + `stat`). A **Rust** engine compiles that text into a tree. The UI shows the tree as a **3D force graph** of bubbles (size = bytes, colour = kind, links = directory edges). You sort nodes into **Maybe / Throw out / Relocate / Keep**, confirm at **Checkout**, and export a stage script plus a restore script. The app refuses to write a delete script. System paths warn. You still can, but the PDF says good luck.

## Current build vs intended native

This repository ships a **working web studio** so the idea can be used today: React, force-graph, Rust→WASM parser.

The design conversations also specified a **native** companion (Rust core, desktop shell, 3D workbench with elastic bags, gesture navigation). That is the MiniMax / infra track. Specs here are the contract for both. See [technical/roadmap.md](technical/roadmap.md).
