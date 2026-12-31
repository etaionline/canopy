import { type ReactNode, useMemo, useState } from "react";
import { findNode, gatherSimilar, suggestFolders } from "@/lib/canopy/heuristics";
import { activeRoot, useCanopy } from "@/lib/canopy/store";
import type { BucketId } from "@/lib/canopy/types";

export function ContextMenu({
  nodeId,
  x,
  y,
  onClose,
}: {
  nodeId: string;
  x: number;
  y: number;
  onClose: () => void;
}) {
  const root = useCanopy((s) => s.root);
  const isolateStack = useCanopy((s) => s.isolateStack);
  const assign = useCanopy((s) => s.assign);
  const toggleTag = useCanopy((s) => s.toggleTag);
  const tags = useCanopy((s) => s.tags);
  const setFocus = useCanopy((s) => s.setFocus);
  const isolate = useCanopy((s) => s.isolate);
  const setGather = useCanopy((s) => s.setGather);
  const setDest = useCanopy((s) => s.setDest);
  const addVirtualFolder = useCanopy((s) => s.addVirtualFolder);
  const virtualFolders = useCanopy((s) => s.virtualFolders);
  const [pane, setPane] = useState<"root" | "basket" | "tag" | "folder">("root");
  const [name, setName] = useState("");

  const tree = root
    ? isolateStack.length
      ? (findNode(root, isolateStack[isolateStack.length - 1]!) ?? root)
      : root
    : null;
  const node = tree && nodeId ? findNode(tree, nodeId) ?? (root ? findNode(root, nodeId) : null) : null;

  const folders = useMemo(() => (node ? suggestFolders(node) : []), [node]);

  if (!node) return null;

  const left = Math.min(x, window.innerWidth - 340);
  const top = Math.min(y, window.innerHeight - 420);

  const send = (bucket: BucketId) => {
    assign(node.id, bucket);
    onClose();
  };

  return (
    <>
      <button type="button" className="fixed inset-0 z-50 cursor-default" onClick={onClose} />
      <div
        className="fixed z-50 w-80 rounded-lg border border-line bg-elevated p-3 shadow-xl"
        style={{ left, top }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <p className="font-mono text-[10px] uppercase tracking-wider text-teal">Node</p>
        <p className="truncate text-sm text-fg">{node.name}</p>
        <p className="truncate font-mono text-[10px] text-muted">{node.path}</p>

        {pane === "root" ? (
          <div className="mt-3 flex flex-col gap-1">
            <MenuBtn onClick={() => setPane("basket")}>Assign to basket</MenuBtn>
            <MenuBtn onClick={() => setPane("tag")}>Apply tag</MenuBtn>
            <MenuBtn onClick={() => setPane("folder")}>Route to folder</MenuBtn>
            {node.isDir ? (
              <MenuBtn
                onClick={() => {
                  setFocus(node.id);
                  onClose();
                }}
              >
                Enter this folder
              </MenuBtn>
            ) : null}
            <MenuBtn
              onClick={() => {
                isolate(node.id);
                onClose();
              }}
            >
              Isolate and start over
            </MenuBtn>
            {root ? (
              <MenuBtn
                onClick={() => {
                  const hits = gatherSimilar(root, node);
                  setGather([node.id, ...hits.map((h) => h.id)]);
                  onClose();
                }}
              >
                Find & gather similar
              </MenuBtn>
            ) : null}
          </div>
        ) : null}

        {pane === "basket" ? (
          <div className="mt-3 flex flex-col gap-1">
            <Back onClick={() => setPane("root")} />
            <MenuBtn onClick={() => send("maybe")}>Maybe</MenuBtn>
            <MenuBtn onClick={() => send("keep")}>Keep</MenuBtn>
            <MenuBtn onClick={() => send("relocate")}>Relocate</MenuBtn>
            <MenuBtn onClick={() => send("throwout")}>Throw out</MenuBtn>
          </div>
        ) : null}

        {pane === "tag" ? (
          <div className="mt-3 flex flex-col gap-1">
            <Back onClick={() => setPane("root")} />
            {tags.map((t) => (
              <MenuBtn
                key={t.id}
                onClick={() => {
                  toggleTag(node.id, t.id);
                  onClose();
                }}
              >
                <span className="mr-2 inline-block size-2 rounded-full" style={{ background: t.color }} />
                {t.name}
              </MenuBtn>
            ))}
          </div>
        ) : null}

        {pane === "folder" ? (
          <div className="mt-3 flex flex-col gap-1">
            <Back onClick={() => setPane("root")} />
            <p className="px-1 text-[10px] uppercase tracking-wider text-subtle">Suggested</p>
            {folders.map((f) => (
              <MenuBtn
                key={f}
                onClick={() => {
                  setDest(node.id, f);
                  onClose();
                }}
              >
                {f}
              </MenuBtn>
            ))}
            {virtualFolders.length ? (
              <>
                <p className="mt-2 px-1 text-[10px] uppercase tracking-wider text-subtle">Yours</p>
                {virtualFolders.map((vf) => (
                  <MenuBtn
                    key={vf.id}
                    onClick={() => {
                      setDest(node.id, vf.dest);
                      onClose();
                    }}
                  >
                    {vf.name}
                  </MenuBtn>
                ))}
              </>
            ) : null}
            <form
              className="mt-2 flex gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return;
                const dest = name.includes("/") ? name : `~/${name.trim()}`;
                addVirtualFolder(name.trim().split("/").pop() || name, dest);
                setDest(node.id, dest);
                onClose();
              }}
            >
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Create folder…"
                className="h-9 min-w-0 flex-1 rounded-sm border border-line bg-void px-2 text-xs"
              />
            </form>
          </div>
        ) : null}
      </div>
    </>
  );
}

function MenuBtn({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-sm px-2 py-2 text-left text-sm text-fg hover:bg-teal/10 hover:text-teal"
    >
      {children}
    </button>
  );
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mb-1 text-left text-[11px] text-pink">
      Back
    </button>
  );
}
