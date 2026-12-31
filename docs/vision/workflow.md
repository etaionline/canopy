# Workflow

The ritual is the product. Features that skip a step are bugs.

```
1. Snapshot     run the command on the machine, save the text
2. Ingest       drop the file (or a sample) into Canopy
3. See          graph first — size, kind, links
4. Filter       exclude system, dim kinds you do not care about
5. Sort         arm a basket, click; or gather; or right-click
6. Checkout     read the list, rename, set destinations
7. Export       JSON inventory, PDF briefing, stage.sh, restore.sh
8. Stage        you run stage.sh on that machine
9. Soak         live with it
10. Decide      restore.sh  —or—  ls the quarantine, then rm -rf that folder
```

## Snapshot (recommended)

Copy the command from Ingest. Redirect to a file. Feed the file to Canopy. Do not paste 400k lines into a textarea unless you enjoy pain.

Linux / GNU:

```bash
sudo du -a --time --time-style=long-iso /home/you > ~/canopy-home.txt 2>/dev/null
```

macOS (BSD `du` has no `--time`):

```bash
find /Users/you -exec stat -f '%z %Sm %N' -t '%Y-%m-%d %H:%M' {} \; > ~/canopy-home.txt
```

The app also parses plain `du -a` and human sizes (`4.0K`).

## Stage, soak, delete

The stage script:

- `set -euo pipefail`
- `mv -n` only (no clobber)
- writes `MANIFEST.txt` in the quarantine
- prints review commands

It does **not** contain `rm`.

The restore script is the reverse `mv` list, last-in first-out.

Delete is documented as a command you copy, not a file you run from the download:

```bash
rm -rf ~/Canopy-Quarantine/<session>
```

If the checkout contains system paths, the PDF’s last page is a tombstone. You have been warned for the last time.
