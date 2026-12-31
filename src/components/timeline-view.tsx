import { useMemo, useRef, useState } from "react";
import { KIND_COLORS, type FileNode } from "@/lib/canopy/types";
import { timedLeaves } from "@/lib/canopy/filter";
import { findNode } from "@/lib/canopy/heuristics";
import { activeRoot, useCanopy } from "@/lib/canopy/store";
import { formatBytes, formatWhen } from "@/lib/canopy/format";
import { blobScale } from "@/lib/canopy/geometry";
import { cn } from "@/lib/utils";

const LENSES = [
  { id: "hour", label: "Hour", ms: 3_600_000 },
  { id: "day", label: "Day", ms: 86_400_000 },
  { id: "week", label: "Week", ms: 7 * 86_400_000 },
  { id: "month", label: "Month", ms: 30 * 86_400_000 },
  { id: "year", label: "Year", ms: 365 * 86_400_000 },
] as const;

export function TimelineView() {
  const store = useCanopy();
  const root = activeRoot(store);
  const [lens, setLens] = useState<(typeof LENSES)[number]["id"]>("month");
  const [center, setCenter] = useState<number | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const opts = {
    excludeSystem: store.excludeSystem,
    kinds: store.kinds,
    search: store.search,
  };

  const leaves = useMemo(() => (root ? timedLeaves(root, opts) : []), [root, store.excludeSystem, store.kinds, store.search]);
  const times = leaves.map((n) => n.mtime!).filter(Boolean);
  const minT = times.length ? Math.min(...times) : Date.now() - 86_400_000;
  const maxT = times.length ? Math.max(...times) : Date.now();
  const span = Math.max(1, maxT - minT);
  const lensMs = LENSES.find((l) => l.id === lens)?.ms ?? LENSES[2].ms;
  const mid = center ?? (minT + maxT) / 2;
  const win0 = mid - lensMs / 2;
  const win1 = mid + lensMs / 2;

  const inLens = leaves.filter((n) => n.mtime! >= win0 && n.mtime! <= win1);
  const bursts = burst(inLens);

  const onBar = (clientX: number) => {
    const el = barRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const t = minT + ((clientX - r.left) / r.width) * span;
    setCenter(t);
  };

  if (!store.hasTimes) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="font-display text-2xl">No dates in this dump</p>
        <p className="max-w-md text-sm text-muted">
          Re-run with GNU <span className="font-mono text-titanium">du -a --time</span> or the macOS
          find+stat command. Timeline stays dark until then.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        {LENSES.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLens(l.id)}
            className={cn(
              "h-9 rounded-sm px-3 text-sm",
              lens === l.id ? "bg-fg text-void" : "text-muted hover:text-fg",
            )}
          >
            {l.label}
          </button>
        ))}
        <span className="ml-auto font-mono text-[11px] text-muted">
          {formatWhen(win0)} — {formatWhen(win1)}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden px-4 pb-4">
        <div className="flex h-full min-w-max items-end gap-4">
          {bursts.map((b) => (
            <BurstCol
              key={b.key}
              items={b.items}
              selectedId={store.selectedId}
              nodeTags={store.nodeTags}
              onPick={(id) => store.select(id)}
            />
          ))}
          {bursts.length === 0 ? (
            <p className="self-center text-sm text-muted">Nothing in this lens. Scrub the bar.</p>
          ) : null}
        </div>
      </div>

      <div className="px-4 pb-24 sm:pb-28">
        <div
          ref={barRef}
          className="relative h-10 cursor-ew-resize overflow-hidden rounded-md border border-line bg-elevated"
          onPointerDown={(e) => {
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            onBar(e.clientX);
          }}
          onPointerMove={(e) => {
            if (e.buttons) onBar(e.clientX);
          }}
        >
          {leaves.map((n) => {
            const x = ((n.mtime! - minT) / span) * 100;
            const glow = (store.nodeTags[n.id] ?? []).length > 0 || store.assignments[n.id];
            return (
              <span
                key={n.id}
                className="absolute top-1 bottom-1 w-px"
                style={{
                  left: `${x}%`,
                  background: KIND_COLORS[n.kind],
                  opacity: glow ? 1 : 0.7,
                  boxShadow: glow ? `0 0 6px ${KIND_COLORS[n.kind]}` : undefined,
                }}
              />
            );
          })}
          <div
            className="absolute top-0 h-full bg-teal/15 ring-1 ring-teal/40"
            style={{
              left: `${((win0 - minT) / span) * 100}%`,
              width: `${(lensMs / span) * 100}%`,
            }}
          />
        </div>
      </div>
    </div>
  );
}

function burst(nodes: FileNode[]) {
  const map = new Map<number, FileNode[]>();
  for (const n of nodes) {
    const k = Math.floor((n.mtime ?? 0) / 60_000);
    const arr = map.get(k) ?? [];
    arr.push(n);
    map.set(k, arr);
  }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([k, items]) => ({ key: String(k), items: items.sort((a, b) => b.size - a.size) }));
}

function BurstCol({
  items,
  selectedId,
  nodeTags,
  onPick,
}: {
  items: FileNode[];
  selectedId: string | null;
  nodeTags: Record<string, string[]>;
  onPick: (id: string) => void;
}) {
  const top = items[0];
  const rest = items.length - 1;
  if (!top) return null;
  const h = 28 + blobScale(top.size) * 22;
  const w = 22 + blobScale(top.size) * 16;
  return (
    <button
      type="button"
      onClick={() => onPick(top.id)}
      className={cn(
        "flex flex-col items-center gap-2 rounded-md px-1 py-2",
        selectedId === top.id && "bg-fg/6",
      )}
    >
      <div
        className="relative rounded-[40%] etched"
        style={{
          width: w,
          height: h,
          background: KIND_COLORS[top.kind],
          boxShadow: (nodeTags[top.id] ?? []).length ? `0 0 16px ${KIND_COLORS[top.kind]}` : undefined,
        }}
      />
      <span className="max-w-[7rem] truncate font-mono text-[10px] text-muted">{top.name}</span>
      <span className="font-mono text-[10px] text-subtle">
        {formatBytes(top.size)}
        {rest > 0 ? ` +${rest}` : ""}
      </span>
    </button>
  );
}

export function TimelineInspector() {
  const store = useCanopy();
  const root = activeRoot(store);
  const selected = store.selectedId && root ? findNode(root, store.selectedId) : null;
  if (!selected) return null;
  return (
    <p className="truncate px-4 text-xs text-muted">
      {selected.path} · {formatWhen(selected.mtime)}
    </p>
  );
}
