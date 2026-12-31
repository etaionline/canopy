import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBytes, formatWhen } from "@/lib/canopy/format";
import { countFiles, findNode } from "@/lib/canopy/heuristics";
import { activeRoot, useCanopy } from "@/lib/canopy/store";
import { KIND_LABELS, WARNING_COPY, type BucketId } from "@/lib/canopy/types";
import { Star, Flame, Pin } from "lucide-react";

export function Inspector() {
  const store = useCanopy();
  const root = activeRoot(store);
  const node = store.selectedId && root ? findNode(root, store.selectedId) : null;
  if (!node) {
    return (
      <div className="hidden w-[22rem] shrink-0 border-l border-line bg-elevated/60 p-4 lg:block">
        <p className="text-sm text-muted">Select a bag to inspect it.</p>
      </div>
    );
  }
  const tags = store.nodeTags[node.id] ?? [];
  const assignment = store.assignments[node.id];

  const send = (bucket: BucketId) => store.assign(node.id, assignment?.bucket === bucket ? null : bucket);

  return (
    <aside className="hidden w-[22rem] shrink-0 overflow-auto border-l border-line bg-elevated/70 p-4 lg:block">
      <p className="font-mono text-[11px] text-teal">{KIND_LABELS[node.kind]}</p>
      <h2 className="mt-1 truncate font-display text-2xl">{node.name}</h2>
      <p className="mt-1 break-all font-mono text-[11px] text-muted">{node.path}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-subtle">Size</dt>
          <dd className="font-mono tabular-nums">{formatBytes(node.size)}</dd>
        </div>
        <div>
          <dt className="text-xs text-subtle">Edited</dt>
          <dd className="font-mono">{formatWhen(node.mtime)}</dd>
        </div>
        <div>
          <dt className="text-xs text-subtle">Contains</dt>
          <dd className="font-mono tabular-nums">{node.isDir ? `${countFiles(node)} files` : "file"}</dd>
        </div>
        <div>
          <dt className="text-xs text-subtle">Warning</dt>
          <dd>{node.warning === "none" ? "—" : node.warning}</dd>
        </div>
      </dl>
      {node.warning !== "none" ? (
        <p className="mt-3 text-xs leading-relaxed text-warn">{WARNING_COPY[node.warning]}</p>
      ) : null}

      <div className="mt-5 grid grid-cols-3 gap-2">
        <Button variant={assignment?.bucket === "throwout" ? "danger" : "outline"} size="sm" onClick={() => send("throwout")}>
          Throw out
        </Button>
        <Button variant={assignment?.bucket === "relocate" ? "teal" : "outline"} size="sm" onClick={() => send("relocate")}>
          Move
        </Button>
        <Button variant={assignment?.bucket === "keep" ? "gold" : "outline"} size="sm" onClick={() => send("keep")}>
          <Star className="size-3.5" />
          Pin
        </Button>
      </div>

      {assignment?.bucket === "relocate" ? (
        <input
          className="mt-3 h-10 w-full rounded-sm border border-line bg-void px-2 font-mono text-xs"
          placeholder="Destination parent path"
          value={assignment.dest ?? ""}
          onChange={(e) => store.setDest(node.id, e.target.value)}
        />
      ) : null}

      <div className="mt-5">
        <p className="text-xs uppercase tracking-wider text-subtle">Tags</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {store.tags.map((t) => {
            const on = tags.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => store.toggleTag(node.id, t.id)}
                className="rounded-sm px-2 py-1 text-xs"
                style={{
                  background: on ? `${t.color}33` : "transparent",
                  color: t.color,
                  boxShadow: `0 0 0 1px ${t.color}55`,
                }}
              >
                {t.name}
              </button>
            );
          })}
        </div>
      </div>

      {node.isDir ? (
        <Button variant="ghost" className="mt-4 w-full" onClick={() => store.setFocus(node.id)}>
          Open bag
        </Button>
      ) : null}
      {node.noise ? (
        <Badge tone="muted" className="mt-3">
          <Flame className="mr-1 size-3" />
          Path looks like cache / vendor noise
        </Badge>
      ) : null}
      {assignment ? (
        <Badge tone="teal" className="mt-2">
          <Pin className="mr-1 size-3" />
          In {assignment.bucket}
        </Badge>
      ) : null}
    </aside>
  );
}
