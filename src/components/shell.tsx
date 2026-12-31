import { Workbench, WorkbenchHud, GatherBar } from "@/components/workbench";
import { TimelineView } from "@/components/timeline-view";
import { MapView } from "@/components/map-view";
import { CatalogView } from "@/components/catalog-view";
import { Checkout } from "@/components/checkout";
import { FolderTree } from "@/components/folder-tree";
import { BasketDock, ArmedHint } from "@/components/baskets";
import { ContextMenu } from "@/components/context-menu";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/canopy/format";
import { findNode, parentPath } from "@/lib/canopy/heuristics";
import { activeRoot, useCanopy } from "@/lib/canopy/store";
import { KIND_LABELS, type Kind, type ViewMode } from "@/lib/canopy/types";
import { cn } from "@/lib/utils";
import {
  ArrowUp,
  Box,
  Clock3,
  LayoutGrid,
  List,
  Search,
  ShieldOff,
  ShoppingBag,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

const VIEWS: { id: ViewMode; label: string; icon: typeof Box }[] = [
  { id: "volume", label: "Graph", icon: Box },
  { id: "map", label: "Treemap", icon: LayoutGrid },
  { id: "timeline", label: "Timeline", icon: Clock3 },
  { id: "catalog", label: "Catalog", icon: List },
  { id: "checkout", label: "Checkout", icon: ShoppingBag },
];

export function Shell() {
  const view = useCanopy((s) => s.view);
  const setView = useCanopy((s) => s.setView);
  const reset = useCanopy((s) => s.reset);
  const sourceLabel = useCanopy((s) => s.sourceLabel);
  const parsedCount = useCanopy((s) => s.parsedCount);
  const engine = useCanopy((s) => s.engine);
  const root = useCanopy((s) => s.root);
  const isolateStack = useCanopy((s) => s.isolateStack);
  const focusId = useCanopy((s) => s.focusId);
  const setFocus = useCanopy((s) => s.setFocus);
  const popIsolate = useCanopy((s) => s.popIsolate);
  const search = useCanopy((s) => s.search);
  const setSearch = useCanopy((s) => s.setSearch);
  const excludeSystem = useCanopy((s) => s.excludeSystem);
  const setExcludeSystem = useCanopy((s) => s.setExcludeSystem);
  const assignments = useCanopy((s) => s.assignments);
  const [left, setLeft] = useState(false);
  const [right, setRight] = useState(false);
  const [ctx, setCtx] = useState<{ id: string; x: number; y: number } | null>(null);

  const tree = root
    ? isolateStack.length
      ? (findNode(root, isolateStack[isolateStack.length - 1]!) ?? root)
      : root
    : null;
  const focus = focusId && tree ? findNode(tree, focusId) ?? tree : tree;
  const parent = focus && tree && focus.id !== tree.id ? parentPath(focus.path) : null;
  const staged = Object.values(assignments).filter((a) => a.bucket === "throwout" || a.bucket === "relocate").length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (ctx) setCtx(null);
        else if (view === "checkout") setView("volume");
        else if (parent) setFocus(parent === "/" ? tree?.id ?? null : parent);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ctx, view, parent, tree, setView, setFocus]);

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-void text-fg">
      <header className="z-20 flex flex-nowrap items-center gap-2 overflow-x-auto border-b border-line bg-elevated/90 px-3 py-2 sm:px-4">
        <button type="button" onClick={() => reset()} className="mr-1 text-left">
          <span className="font-display text-lg font-semibold leading-none tracking-tight">Canopy</span>
        </button>
        <Badge tone="teal" className="hidden sm:inline-flex">
          {sourceLabel}
        </Badge>
        <Badge tone="muted" className="tabular-nums">
          {tree ? formatBytes(tree.size) : "—"}
          {parsedCount ? ` · ${parsedCount.toLocaleString()} rows` : ""}
          {engine ? ` · ${engine.replace("canopy-parse-", "")}` : ""}
        </Badge>
        <nav className="flex flex-1 flex-wrap items-center gap-1">
          {VIEWS.map((v) => {
            const Icon = v.icon;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-sm px-2.5 text-sm",
                  view === v.id ? "bg-fg text-void" : "text-muted hover:text-fg",
                )}
              >
                <Icon className="size-3.5" />
                <span className="hidden sm:inline">{v.label}</span>
                {v.id === "checkout" && staged ? (
                  <span className="rounded-full bg-pink px-1.5 font-mono text-[10px] text-void">{staged}</span>
                ) : null}
              </button>
            );
          })}
        </nav>
        <label className="relative hidden items-center md:flex">
          <Search className="absolute left-2 size-3.5 text-subtle" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find…"
            className="h-9 w-44 rounded-sm border border-line bg-void pl-7 pr-2 text-sm"
          />
        </label>
        <button
          type="button"
          onClick={() => setExcludeSystem(!excludeSystem)}
          className={cn(
            "inline-flex h-9 items-center gap-1 rounded-sm px-2 text-xs",
            excludeSystem ? "text-teal" : "text-warn",
          )}
          title="Exclude system files"
        >
          <ShieldOff className="size-3.5" />
          <span className="hidden lg:inline">{excludeSystem ? "System hidden" : "System shown"}</span>
        </button>
        {parent ? (
          <button
            type="button"
            onClick={() => setFocus(parent === "/" ? tree?.id ?? null : parent)}
            className="inline-flex h-9 items-center gap-1 rounded-sm px-2 text-sm text-muted hover:text-fg"
          >
            <ArrowUp className="size-3.5" />
            Up
          </button>
        ) : null}
        {isolateStack.length ? (
          <button type="button" onClick={() => popIsolate()} className="text-xs text-pink">
            Pop isolate
          </button>
        ) : null}
      </header>
      {view === "volume" || view === "map" || view === "catalog" ? (
        <div className="z-20 flex gap-1 overflow-x-auto border-b border-line bg-elevated/80 px-3 py-1">
          <KindToggles />
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1">
        <aside
          className={cn(
            "absolute bottom-16 left-0 top-0 z-20 hidden w-64 overflow-hidden border-r border-line bg-elevated/95 p-3 lg:block",
            left ? "opacity-100" : "rail-hidden pointer-events-none",
          )}
          onMouseLeave={() => setLeft(false)}
        >
          <FolderTree />
        </aside>
        <button
          type="button"
          className="absolute bottom-1/2 left-0 z-30 hidden h-16 w-3 -translate-y-1/2 rounded-r-sm bg-blue/80 lg:block"
          aria-label="Folders"
          onMouseEnter={() => setLeft(true)}
          onClick={() => setLeft((v) => !v)}
        />

        <aside
          className={cn(
            "absolute bottom-16 right-0 top-0 z-20 hidden w-56 overflow-auto border-l border-line bg-elevated/95 p-3 lg:block",
            right ? "opacity-100" : "rail-hidden pointer-events-none",
          )}
          onMouseLeave={() => setRight(false)}
        >
          <TagsPanel />
        </aside>
        <button
          type="button"
          className="absolute bottom-1/2 right-0 z-30 hidden h-16 w-3 -translate-y-1/2 rounded-l-sm bg-teal/80 lg:block"
          aria-label="Tags"
          onMouseEnter={() => setRight(true)}
          onClick={() => setRight((v) => !v)}
        />

        <button
          type="button"
          className="absolute left-2 top-2 z-30 grid size-10 place-items-center rounded-sm border border-line bg-elevated lg:hidden"
          onClick={() => setLeft((v) => !v)}
        >
          {left ? <X className="size-4" /> : <Box className="size-4" />}
        </button>
        <button
          type="button"
          className="absolute right-2 top-2 z-30 grid size-10 place-items-center rounded-sm border border-line bg-elevated lg:hidden"
          onClick={() => setRight((v) => !v)}
        >
          {right ? <X className="size-4" /> : <Tag className="size-4" />}
        </button>
        {left ? (
          <aside className="absolute bottom-16 left-0 top-12 z-40 w-64 overflow-auto border-r border-line bg-elevated p-3 lg:hidden">
            <FolderTree />
          </aside>
        ) : null}
        {right ? (
          <aside className="absolute bottom-16 right-0 top-12 z-40 w-56 overflow-auto border-l border-line bg-elevated p-3 lg:hidden">
            <TagsPanel />
          </aside>
        ) : null}

        <div className="absolute inset-0">
          {view === "volume" ? (
            <Workbench onContext={(id, x, y) => setCtx({ id, x, y })} />
          ) : view === "timeline" ? (
            <TimelineView />
          ) : view === "map" ? (
            <MapView />
          ) : view === "catalog" ? (
            <CatalogView />
          ) : (
            <Checkout />
          )}
        </div>

        {view === "volume" ? (
          <>
            <WorkbenchHud />
            <GatherBar />
            <ArmedHint />
          </>
        ) : null}
        {view !== "checkout" ? <BasketDock /> : null}
      </div>

      {ctx ? (
        <ContextMenu nodeId={ctx.id} x={ctx.x} y={ctx.y} onClose={() => setCtx(null)} />
      ) : null}
    </div>
  );
}

function TagsPanel() {
  const tags = useCanopy((s) => s.tags);
  const armedTag = useCanopy((s) => s.armedTag);
  const armTag = useCanopy((s) => s.armTag);
  const selectedId = useCanopy((s) => s.selectedId);
  const toggleTag = useCanopy((s) => s.toggleTag);
  const addTag = useCanopy((s) => s.addTag);
  const [name, setName] = useState("");

  return (
    <div>
      <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">Tags</p>
      <p className="mb-3 text-xs text-muted">
        Tap a tag to arm it, then tap files. Or select a file and tap a tag.
      </p>
      <div className="flex flex-col gap-1.5">
        {tags.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              if (selectedId && !armedTag) toggleTag(selectedId, t.id);
              else armTag(armedTag === t.id ? null : t.id);
            }}
            className={cn(
              "flex items-center gap-2 rounded-sm border px-2 py-2 text-sm",
              armedTag === t.id ? "basket-armed" : "border-line",
            )}
            style={{ color: t.color }}
          >
            <span className="size-2.5 rounded-full" style={{ background: t.color }} />
            {t.name}
          </button>
        ))}
      </div>
      <form
        className="mt-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          addTag({
            id: name.trim().toLowerCase().replace(/\s+/g, "-"),
            name: name.trim(),
            color: "#00f0d0",
            glyph: "pin",
          });
          setName("");
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New tag…"
          className="h-9 w-full rounded-sm border border-line bg-void px-2 text-xs"
        />
      </form>
    </div>
  );
}

function KindToggles() {
  const kinds = useCanopy((s) => s.kinds);
  const toggleKind = useCanopy((s) => s.toggleKind);
  const keys = Object.keys(KIND_LABELS) as Kind[];
  return (
    <div className="flex max-w-full gap-1 overflow-x-auto">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => toggleKind(k)}
            className={cn(
              "h-7 shrink-0 rounded-full px-2 text-[11px]",
              kinds[k] ? "text-fg" : "text-subtle line-through",
            )}
          >
            {KIND_LABELS[k]}
          </button>
        ))}
      </div>
  );
}
