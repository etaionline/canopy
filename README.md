# Canopy

A disk decision studio. You feed it a `du` dump. It turns the disk into a graph of bubbles you can sort with your hands. It never deletes anything. It writes a **stage** script (move to quarantine), a **restore** script (put it back), and a briefing. You run those yourself. When the soak is clean, you delete one folder.

```
dump → graph → baskets → checkout → stage → soak → restore or rm
```

## This repo

| Path | What it is |
|---|---|
| [`docs/`](docs/README.md) | Vision, conversation record, product spec, technical notes |
| [`public/`](public/) | Brand and static assets |
| [`code/`](code/README.md) | The product. Backend (Rust) and frontend (the live UI) |
| [`src/`](src/README.md) | Live web app (TanStack Start). Same tree as `code/frontend` |

Start here if you are **reading**: [`docs/README.md`](docs/README.md)

Start here if you are **building**: [`docs/builders/start-here.md`](docs/builders/start-here.md)

Start here if you are **MiniMax picking this up**: [`docs/builders/minimax.md`](docs/builders/minimax.md)

## Run the web app

```bash
npm install
npm run dev          # Vite on 8080
npm run wasm:build   # rebuild the Rust parser → WASM (needs rustc + wasm-bindgen)
```

Drop a dump, or click **Home folder** / **Linux VPS** / **Recovered drive**.

## What it is not

- Not a file manager that mutates your disk from the browser.
- Not a `rm` generator. Delete is one atomic folder you type yourself after you have looked.
- Not a live `du` daemon. One snapshot in, full picture, then you decide.
