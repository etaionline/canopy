# Code

All product code lives here. Two halves, one ritual.

```
code/
  backend/canopy-parse/   Rust dump compiler (crate, CLI, WASM source)
  frontend → ../src       Live UI (symlink). Vite still serves from /src.
```

Why the symlink: the web host in this repo expects `src/routes` and `src/router.tsx` at the workspace root. The UI is not forked. `code/frontend` is the same tree so a builder opening `code/` sees both ends.

```
dump text  →  backend::parse_dump  →  FileNode JSON
                                   →  frontend store → graph / baskets / scripts
```

- Backend map: [backend/README.md](backend/README.md)
- Frontend map: [../docs/builders/codebase-map.md](../docs/builders/codebase-map.md)
- How to run: [../docs/builders/start-here.md](../docs/builders/start-here.md)
