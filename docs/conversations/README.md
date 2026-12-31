# Conversation record

Canopy was designed in two rooms, then built in a third.

| Room | Role | Document |
|---|---|---|
| **Gemini** | Architecture and native vision. Rust core, 3D workbench, elastic bags, timeline lens, safety ritual. | [gemini.md](gemini.md) |
| **Grok** | Product decisions, the working web studio, 3D graph as the main view, basket language, Rust WASM engine. | [grok.md](grok.md) |
| **MiniMax** | Next: native / infra implementation against this spec. | [../builders/minimax.md](../builders/minimax.md) |

Nothing here is a transcript. It is a **decision log**: what was asked, what was chosen, what was rejected, and why the running app looks the way it does.

If a future builder wants to “just make it 3D bags in Bevy,” that is allowed — the concepts in `docs/vision` still apply. The web graph is the current readable implementation of the same objects.
