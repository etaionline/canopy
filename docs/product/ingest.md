# Ingest

The first screen is the only time you talk to `du`.

## Recommended

1. Copy the Linux or Mac command from the page.
2. Run it on the machine, redirect to a file.
3. Drop the file on Canopy.

Paste still works. Samples exist so you can learn the UI without a dump:

| Sample | What it teaches |
|---|---|
| Home folder | Documents, photos, a movie, `node_modules`, caches, a key |
| Linux VPS | Web root, docker overlay, logs, a home you care about |
| Recovered drive | Old photos, iPhoto library, disk images, noise |

## Commands the app offers

**GNU / Linux**

```bash
sudo du -a --time --time-style=long-iso /path > ~/canopy-dump.txt 2>/dev/null
```

**macOS** (BSD `du` has no `--time`)

```bash
find /path -exec stat -f '%z %Sm %N' -t '%Y-%m-%d %H:%M' {} \; > ~/canopy-dump.txt
```

Also accepted: `du -ah`, `du -a`, mixed human sizes (`4.0K`), quoted paths, `total` / `Permission denied` lines (skipped).

## After ingest

You land on the **graph**, focused on the common-prefix root. The header shows source label, total bytes, row count, and the engine (`rust` or `ts`).
