# Exports

Nothing leaves Canopy that can delete your disk. Four artifacts:

## JSON inventory

The tree (or the focused subtree), assignments, tags, session stamp. For other tools, or for a later Canopy.

## PDF briefing

A printable pass: totals, basket lists, warnings, soak notes. If any checked-out path is **system**, the last page is a tombstone — reverse script, good luck.

## `stage.sh`

```bash
#!/usr/bin/env bash
set -euo pipefail
# mkdir quarantine
# mv -n sources → quarantine or relocate dest
# append MANIFEST.txt
# print review commands
```

No `rm`. `mv -n` so a second run will not clobber.

## `restore.sh`

Reverse of stage, last move first. Same `mv -n`. If you already deleted the quarantine, restore cannot help you — that is the point of soak-then-look.

## Review commands (shown, not a fifth file)

```bash
ls -la ~/Canopy-Quarantine/<session>
du -sh ~/Canopy-Quarantine/<session>
find ~/Canopy-Quarantine/<session> -maxdepth 3 | head
```

## Delete (shown, not a file)

```bash
rm -rf ~/Canopy-Quarantine/<session>
```

You copy that when you are ready. The app will not download it as a script.
