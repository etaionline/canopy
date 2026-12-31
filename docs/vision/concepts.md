# Concepts

These are the objects. If a feature does not map to one of them, it does not belong yet.

## Dump

A text snapshot of a tree. Preferred form:

```
SIZE  YYYY-MM-DD  HH:MM  /absolute/path
```

GNU: `du -a --time --time-style=long-iso`. macOS: `find` + `stat`. Plain `du -a` also works (no dates, timeline goes dark).

**One dump, once.** The app will give you the command. It will not play twenty questions with `du`.

## Blob / bubble

A file or folder as a body in space.

| Property | Maps to |
|---|---|
| Scale | Size (log so a movie and a text file can share a scene) |
| Colour | Kind (image, video, code, archive, zero-byte, folder…) |
| Links | Directory edges |
| Hub | The folder you are standing in |

The long-term workbench (native) uses **elastic bags**: a folder is a metallic envelope whose geometry is the mass of what it contains, so a giant buried three levels down still deforms the parent. The current web build uses **force-graph bubbles** as the readable cousin of that idea.

## Focus

You never render the entire disk as equal peers. You stand in a folder (the hub). Its children orbit. Double-click a folder to step in. The tree on the left is the same focus.

## Baskets

Four bowls on the table. Nodes go in. They can come out.

| Basket | Meaning | Disk effect later |
|---|---|---|
| **Maybe** | Not decided | None |
| **Throw out** | Stage into quarantine | `mv` into `~/Canopy-Quarantine/<session>` |
| **Relocate** | Assign a destination (or a virtual folder) | `mv` to that dest |
| **Keep** | Favourite / do not touch | None |

Arm a basket, then click nodes. Or right-click. Or multi-select and dump the gathering.

## Tags

Sticky labels with a glyph and a colour (star, pin, flame, key…). They ride on the node. They do not move files. They survive into the JSON and the PDF.

## Quarantine

A staging directory on **your** machine, named with the session stamp. Throw-outs land here with their relative paths preserved. It is a box, not a shredder.

## Soak

After the stage script, you use the machine. Open the apps. Sleep on it. If something broke, you restore. If nothing broke, you look inside the box, then you delete the box.

## Checkout

The counter. Confirm what is in Throw out and Relocate. Rename. Assign destinations. Isolate a subtree and start a nested session. Export.

## Isolate

Take one folder, hide the rest of the dump, work as if that folder were the disk. The isolate stack is breadcrumb-shaped. Pop to return.

## Warning levels

| Level | Typical | UI |
|---|---|---|
| none | ordinary | quiet |
| data | Documents, Pictures, Mail | amber |
| secret | `.ssh`, `.env`, keys | red |
| system | `/usr`, `/System`, headers, CLT | red, still allowed |

The app never blocks a determined person. It turns the lights on.

## Exclude system / kind scan

Toggles. System paths and noisy caches can leave the scene. Kind checkboxes decide what is even in the scan (images, video, zero-byte sparks, …).
