#!/bin/sh
set -eu
ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT/code/backend/canopy-parse"
cargo build --release --lib --target wasm32-unknown-unknown
mkdir -p "$ROOT/src/lib/canopy/wasm"
wasm-bindgen --target web --out-dir "$ROOT/src/lib/canopy/wasm" --out-name canopy_parse \
  target/wasm32-unknown-unknown/release/canopy_parse.wasm
JS="$ROOT/src/lib/canopy/wasm/canopy_parse.js"
if [ -f "$JS" ]; then
  printf '%s\n%s\n' '// @ts-nocheck' "$(cat "$JS")" > "$JS.tmp"
  mv "$JS.tmp" "$JS"
fi
echo "wrote src/lib/canopy/wasm from code/backend/canopy-parse"
