# Safety

Canopy is allowed to be wrong about taste. It is not allowed to be casual about deletion.

## Rules

1. **The app does not mutate the disk.** No `fs`, no SSH, no agent that “just runs it.”
2. **Stage is `mv -n`.** Never overwrite. Never `rm` in that file.
3. **Restore is the reverse `mv -n`.** Generated whenever stage is.
4. **Delete is not a download.** The quarantine `rm -rf` is shown as a command to copy after review.
5. **System / secret / data** are labels with volume, not permission bits. You can still throw `/usr`. The UI and the PDF get louder.
6. **Soak is part of the product.** Scripts print review commands. Checkout lists soak notes. There is no “confirm delete” modal that skips looking.

## Warning map (engine)

| Level | Examples |
|---|---|
| system | `/usr`, `/bin`, `/System`, `/Library/Developer`, `/etc`, `/proc`, linux-headers |
| secret | `.ssh`, `.gnupg`, `.aws`, `.env`, `id_ed25519`, `*.pem`, keychains |
| data | Documents, Pictures, Movies, Desktop, Downloads, Mail |
| none | the rest |

Noise (filterable, not a warning): `node_modules`, `.git`, caches, DerivedData, Trash, `linux-headers`, CommandLineTools, …

## PDF tombstone

If checkout contains any `warning === "system"` path, the briefing ends with a last-chance page: you are about to stage paths that can brick the machine; restore exists; good luck.

## What “varying degrees of warning” means in the UI

- Inspector: colour + copy for secret/system/data.
- Checkout rows: same.
- Exclude-system toggle: hide the crowd of headers so you can see the home folder — not so you forget `/usr` exists.
- Kind scan: uncheck `zero` to hide kconfig sparks.

The engine still parses them. Filters only change what you *see*.
