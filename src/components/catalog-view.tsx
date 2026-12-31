import { KIND_COLORS, KIND_LABELS, type FileNode } from "@/lib/canopy/types";
import { flattenVisible } from "@/lib/canopy/filter";
import { findNode } from "@/lib/canopy/heuristics";
import { activeRoot, useCanopy } from "@/lib/canopy/store";
import { formatBytes, formatWhen } from "@/lib/canopy/format";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

export function CatalogView() {
  const store = useCanopy();
  const root = activeRoot(store);
  const opts = {
    excludeSystem: store.excludeSystem,
    kinds: store.kinds,
    search: store.search,
  };
  const rows = useMemo(() => {
    if (!root) return [];
    const focus = store.focusId ? findNode(root, store.focusId) ?? root : root;
    return flattenVisible(focus, opts)
      .filter((n) => n.id !== focus.id)
      .sort((a, b) => b.size - a.size)
      .slice(0, 400);
  }, [root, store.focusId, store.excludeSystem, store.kinds, store.search]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <p className="text-sm text-muted">{rows.length} visible nodes</p>
      </div>
      <div className="min-h-0 flex-1 overflow-auto px-3 pb-24">
        <table className="w-full table-fixed border-collapse text-left text-sm">
          <colgroup>
            <col className="w-[38%]" />
            <col className="w-[16%]" />
            <col className="w-[14%]" />
            <col className="w-[18%]" />
            <col className="w-[14%]" />
          </colgroup>
          <thead className="sticky top-0 bg-void text-[11px] uppercase tracking-wider text-teal">
            <tr>
              <th className="px-2 py-2 font-medium">Name</th>
              <th className="px-2 py-2 font-medium">Kind</th>
              <th className="px-2 py-2 font-medium">Size</th>
              <th className="px-2 py-2 font-medium">Edited</th>
              <th className="px-2 py-2 font-medium">Tags</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((n) => (
              <Row
                key={n.id}
                node={n}
                selected={store.selectedId === n.id}
                tags={(store.nodeTags[n.id] ?? []).map((id) => store.tags.find((t) => t.id === id)?.name ?? id)}
                onSelect={() => store.select(n.id)}
                onOpen={() => n.isDir && store.setFocus(n.id)}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({
  node,
  selected,
  tags,
  onSelect,
  onOpen,
}: {
  node: FileNode;
  selected: boolean;
  tags: string[];
  onSelect: () => void;
  onOpen: () => void;
}) {
  return (
    <tr
      onClick={onSelect}
      onDoubleClick={onOpen}
      className={cn(
        "cursor-pointer border-t border-line/60 hover:bg-fg/4",
        selected && "bg-teal/8",
      )}
    >
      <td className="truncate px-2 py-2 font-mono text-xs" title={node.path}>
        {node.name}
      </td>
      <td className="px-2 py-2">
        <span className="inline-flex items-center gap-2">
          <i className="size-2 rounded-full" style={{ background: KIND_COLORS[node.kind] }} />
          {KIND_LABELS[node.kind]}
        </span>
      </td>
      <td className="px-2 py-2 font-mono text-xs tabular-nums">{formatBytes(node.size)}</td>
      <td className="px-2 py-2 font-mono text-xs text-muted">{formatWhen(node.mtime)}</td>
      <td className="px-2 py-2 text-xs text-titanium">{tags.join(" · ")}</td>
    </tr>
  );
}
