# Views

Five views, one tree. The graph is home.

## Graph (home)

Force-directed 3D network.

- Hub = the folder you are in.
- Children = bubbles, log-scaled, kind-coloured, linked to the hub.
- Drag to orbit. Scroll to dolly. Click empty space to spin.
- Click a node: select + inspector.
- Double-click a folder: step in (new hub).
- Right-click: Maybe / Throw out / Relocate / Keep / isolate / copy path.
- Arm a basket, then click — the node drops in.

Caps at 48 children per hub so a `node_modules` does not freeze the scene; the rest wait in the catalog.

## Treemap

Squarified 2D map of the same focus. Area = size. Click to select, double-click to enter. Spare eyes when you want packing, not orbit.

## Timeline

Requires mtimes. A canvas track, colour ticks by kind, brighter ticks for tags. Drag a **lens** to set the window. Cards in the lens. Wheel to pan time.

## Catalog

Sortable table of the current focus (the hub itself is omitted so you do not throw out `/` by accident). Search. Click to select.

## Checkout

The counter. Two columns: **Throw out** and **Relocate**. Rename. Destination field. Isolate. Export buttons live here and in the inspector.

## Chrome around the views

- **Folder tree** (left) — same focus, does not collapse away; on small screens it fades until the edge.
- **Inspector** (right) — the selected node, large. Path, size, date, kind, warnings, tags, basket, gathering.
- **Basket dock** — four bowls + virtual folders you add.
- **HUD** — exclude system, kind pills, search, isolate stack.
