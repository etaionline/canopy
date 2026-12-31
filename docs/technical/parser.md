# Parser

Crate: [`code/backend/canopy-parse`](../../code/backend/canopy-parse)

Public WASM API:

```text
engine_name() -> "canopy-parse-rust"
parse_dump(text) -> JSON
```

JSON shape:

```json
{
  "engine": "canopy-parse-rust",
  "entries": 47,
  "skipped": 0,
  "hasTimes": true,
  "guessedUnit": "bytes",
  "root": { "id": "...", "name": "...", "path": "...", "size": 0, "isDir": true, "children": [], "kind": "folder", "warning": "none", "noise": false }
}
```

On failure: `{ "error": "Nothing parsed. First lines: …" }`.

## Line grammar

Tried in order, per non-empty line:

1. Skip `#`, `total`, `Permission denied`, `du:`, `find:`, `stat:`.
2. `INT  YYYY-MM-DD  HH:MM[:SS]  PATH` — GNU `du --time`.
3. `INT  PATH` — plain `du -a`.
4. `HUMAN  YYYY-MM-DD  HH:MM  PATH` — `du -ah --time`.
5. `HUMAN  PATH` — `du -ah`.

Human tokens: `4.0K`, `12M`, `1.5GiB`. Paths may be quoted; `\ ` unescaped; trailing slashes stripped.

Dates become UTC unix-ms via the Howard Hinnant civil-from-days algorithm (no chrono crate, keeps WASM small).

## Tree

- Normalize paths, ensure all parents exist (synthetic dirs).
- Root = common prefix of all paths, or `{snapshot}` if there is no shared parent.
- Directory size = max(own, sum of children).
- mtime of a dir = latest child.
- Children sorted by size descending.
- Kind from extension / dir / zero-byte.
- Warning from path heuristics (system / secret / data).
- Noise from caches, `node_modules`, headers, Command Line Tools, …

## Rebuild WASM

Needs `rustc`, `wasm32-unknown-unknown`, `wasm-bindgen-cli` (pinned to `0.2.127`).

```bash
npm run wasm:build
```

Writes glue into `src/lib/canopy/wasm/` (loaded by `rust-engine.ts`).

Native CLI (stdin → JSON), from the crate dir:

```bash
cargo run -- < dump.txt > tree.json
```
