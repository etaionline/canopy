import { useState } from "react";
import { ChevronRight, Folder, File } from "lucide-react";
import type { FileNode } from "@/lib/canopy/types";
import { KIND_COLORS } from "@/lib/canopy/types";
import { formatBytes } from "@/lib/canopy/format";
import { findNode } from "@/lib/canopy/heuristics";
import { useCanopy } from "@/lib/canopy/store";
import { cn } from "@/lib/utils";

function Row({
  node,
  depth,
  focusId,
  selectedId,
  assignment,
}: {
  node: FileNode;
  depth: number;
  focusId: string | null;
  selectedId: string | null;
  assignment?: string;
}) {
  const [open, setOpen] = useState(depth < 1);
  const tapNode = useCanopy((s) => s.tapNode);
  const setFocus = useCanopy((s) => s.setFocus);
  const isDir = node.isDir && node.children.length > 0;

  return (
    <div>
      <div
        className={cn(
          "group flex h-8 cursor-pointer items-center gap-1 rounded-sm pr-2 text-[13px] hover:bg-fg/6",
          selectedId === node.id && "bg-teal/10",
          focusId === node.id && "text-teal",
        )}
        style={{ paddingLeft: 8 + depth * 12 }}
        onClick={() => tapNode(node.id)}
        onDoubleClick={() => node.isDir && setFocus(node.id)}
      >
        <button
          type="button"
          className="grid size-5 place-items-center text-subtle"
          onClick={(e) => {
            e.stopPropagation();
            if (isDir) setOpen((v) => !v);
          }}
        >
          {isDir ? (
            <ChevronRight className={cn("size-3.5 transition", open && "rotate-90")} />
          ) : (
            <span className="size-3.5" />
          )}
        </button>
        {node.isDir ? (
          <Folder className="size-3.5 shrink-0" style={{ color: KIND_COLORS.folder }} />
        ) : (
          <File className="size-3.5 shrink-0" style={{ color: KIND_COLORS[node.kind] }} />
        )}
        <span className="min-w-0 flex-1 truncate">{node.name}</span>
        {assignment ? (
          <span className="size-1.5 shrink-0 rounded-full bg-pink" title={assignment} />
        ) : null}
        <span className="shrink-0 font-mono text-[10px] text-subtle">{formatBytes(node.size)}</span>
      </div>
      {open && isDir
        ? node.children.slice(0, 80).map((c) => (
            <Row
              key={c.id}
              node={c}
              depth={depth + 1}
              focusId={focusId}
              selectedId={selectedId}
              assignment={undefined}
            />
          ))
        : null}
    </div>
  );
}

export function FolderTree() {
  const storeRoot = useCanopy((s) => s.root);
  const isolateStack = useCanopy((s) => s.isolateStack);
  const focusId = useCanopy((s) => s.focusId);
  const selectedId = useCanopy((s) => s.selectedId);
  const virtualFolders = useCanopy((s) => s.virtualFolders);
  const addVirtualFolder = useCanopy((s) => s.addVirtualFolder);
  const setDest = useCanopy((s) => s.setDest);
  const selected = selectedId;
  const root = storeRoot
    ? isolateStack.length
      ? (findNode(storeRoot, isolateStack[isolateStack.length - 1]!) ?? storeRoot)
      : storeRoot
    : null;
  const [newName, setNewName] = useState("");

  if (!root) return null;

  return (
    <div className="flex h-full flex-col">
      <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Folders</p>
      <div className="min-h-0 flex-1 overflow-auto">
        <Row node={root} depth={0} focusId={focusId} selectedId={selectedId} />
      </div>
      <div className="mt-3 border-t border-line pt-3">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
          Virtual
        </p>
        <ul className="space-y-1">
          {virtualFolders.map((vf) => (
            <li key={vf.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-fg/6"
                onClick={() => selected && setDest(selected, vf.dest)}
              >
                <span className="truncate text-teal">{vf.name}</span>
                <span className="font-mono text-[10px] text-subtle">{vf.dest}</span>
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-2 flex gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newName.trim()) return;
            const dest = newName.includes("/") ? newName : `~/${newName.trim()}`;
            addVirtualFolder(newName.trim().split("/").pop() || newName, dest);
            setNewName("");
          }}
        >
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New folder…"
            className="h-9 min-w-0 flex-1 rounded-sm border border-line bg-void px-2 text-xs text-fg"
          />
        </form>
      </div>
    </div>
  );
}
