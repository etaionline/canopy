# Backend — canopy-parse

Rust crate that turns `du` / `stat` text into a file tree.

| | |
|---|---|
| Crate | `canopy-parse` |
| Types | `cdylib` (WASM) + `rlib` (native) + bin (stdin JSON) |
| Entry | `canopy-parse/src/lib.rs` |
| Glue | built into `../../src/lib/canopy/wasm/` |

```bash
# native JSON
cd canopy-parse && cargo run -- < dump.txt

# tests
cargo test

# web
npm run wasm:build   # from repo root
```

Spec: [../../docs/technical/parser.md](../../docs/technical/parser.md)

Keep `parse_dump` JSON stable. Native Canopy should link this crate rather than rewrite the grammar.
