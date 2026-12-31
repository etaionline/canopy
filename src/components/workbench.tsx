import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { FileNode } from "@/lib/canopy/types";
import { visibleChildren } from "@/lib/canopy/filter";
import { findNode, gatherSimilar } from "@/lib/canopy/heuristics";
import { graphFromFocus, type GraphNode } from "@/lib/canopy/graph";
import { activeRoot, useCanopy } from "@/lib/canopy/store";
import { formatBytes } from "@/lib/canopy/format";
import type { ForceGraph3DInstance } from "3d-force-graph";

function bubbleSprite(node: GraphNode, selected: boolean, tagged: boolean, bucket?: string): THREE.Sprite {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const sprite = new THREE.Sprite();
  if (!ctx) return sprite;

  const r = size / 2 - 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
  ctx.fillStyle = node.color;
  ctx.globalAlpha = node.isDir ? 0.92 : 1;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = selected ? 14 : tagged ? 10 : 6;
  ctx.strokeStyle = selected ? "#00f0d0" : tagged ? "#fbbf24" : "rgba(255,255,255,0.35)";
  ctx.stroke();

  if (bucket === "throwout") ctx.fillStyle = "#ff6b6b";
  else if (bucket === "maybe") ctx.fillStyle = "#8b97a8";
  else if (bucket === "relocate") ctx.fillStyle = "#00f0d0";
  else if (bucket === "keep") ctx.fillStyle = "#4ade80";
  if (bucket) {
    ctx.beginPath();
    ctx.arc(size * 0.78, size * 0.22, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#0c1015";
  ctx.font = `${node.isHub ? 700 : 600} 28px Outfit, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = node.name.length > 16 ? `${node.name.slice(0, 14)}…` : node.name;
  ctx.fillText(label, size / 2, size / 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sprite.material = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const s = 5 + node.val * 0.55;
  sprite.scale.set(s, s, 1);
  return sprite;
}

export function Workbench({
  onContext,
}: {
  onContext: (nodeId: string, x: number, y: number) => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const graphRef = useRef<ForceGraph3DInstance | null>(null);
  const [ready, setReady] = useState(false);

  const root = useCanopy((s) => s.root);
  const isolateStack = useCanopy((s) => s.isolateStack);
  const focusId = useCanopy((s) => s.focusId);
  const selectedId = useCanopy((s) => s.selectedId);
  const excludeSystem = useCanopy((s) => s.excludeSystem);
  const kinds = useCanopy((s) => s.kinds);
  const search = useCanopy((s) => s.search);
  const gatherIds = useCanopy((s) => s.gatherIds);
  const assignments = useCanopy((s) => s.assignments);
  const nodeTags = useCanopy((s) => s.nodeTags);
  const tapNode = useCanopy((s) => s.tapNode);
  const setFocus = useCanopy((s) => s.setFocus);
  const select = useCanopy((s) => s.select);
  const selectedRef = useRef(selectedId);
  const tagsRef = useRef(nodeTags);
  const assignRef = useRef(assignments);
  selectedRef.current = selectedId;
  tagsRef.current = nodeTags;
  assignRef.current = assignments;

  const focusRoot = root
    ? isolateStack.length
      ? (findNode(root, isolateStack[isolateStack.length - 1]!) ?? root)
      : root
    : null;
  const focus =
    focusId && focusRoot ? (findNode(focusRoot, focusId) ?? focusRoot) : focusRoot;

  const extras = useMemo(() => {
    if (!root || !gatherIds?.length) return [];
    return gatherIds.map((id) => findNode(root, id)).filter(Boolean) as FileNode[];
  }, [root, gatherIds]);

  const data = useMemo(() => {
    if (!focus) return { nodes: [], links: [], hidden: 0 };
    return graphFromFocus(
      focus,
      { excludeSystem, kinds, search },
      extras.length ? extras : undefined,
    );
  }, [focus, excludeSystem, kinds, search, extras]);

  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !wrap.current) return;
    let dead = false;
    let g: ForceGraph3DInstance | null = null;
    void import("3d-force-graph").then((mod) => {
      if (dead || !wrap.current) return;
      const ForceGraph3D = mod.default;
      g = ForceGraph3D()(wrap.current)
        .backgroundColor("#0c1015")
        .showNavInfo(false)
        .nodeLabel((n: GraphNode) => `${n.name} · ${formatBytes(n.size)}`)
        .nodeVal("val")
        .nodeRelSize(6)
        .nodeOpacity(1)
        .nodeColor((n: GraphNode) => n.color)
        .nodeThreeObject((n: GraphNode) =>
          bubbleSprite(
            n,
            n.id === selectedRef.current,
            (tagsRef.current[n.id] ?? []).length > 0,
            assignRef.current[n.id]?.bucket,
          ),
        )
        .linkColor(() => "rgba(59,158,255,0.45)")
        .linkWidth(1.25)
        .linkOpacity(0.7)
        .enableNodeDrag(true)
        .warmupTicks(80)
        .cooldownTicks(160)
        .d3AlphaDecay(0.022)
        .d3VelocityDecay(0.28)
        .onNodeClick((n: GraphNode) => {
          tapNode(n.id);
        })
        .onNodeRightClick((n: GraphNode, ev: MouseEvent) => {
          ev.preventDefault();
          select(n.id);
          onContext(n.id, ev.clientX, ev.clientY);
        })
        .onBackgroundClick(() => select(null));

      g.graphData({
        nodes: dataRef.current.nodes.map((n) => ({ ...n })),
        links: dataRef.current.links.map((l) => ({ ...l })),
      });
      const charge = g.d3Force("charge");
      if (charge && typeof charge.strength === "function") charge.strength(-420);
      const link = g.d3Force("link");
      if (link && typeof link.distance === "function") link.distance(110);
      const center = g.d3Force("center");
      if (center && typeof center.strength === "function") center.strength(0.12);
      graphRef.current = g;
      const { width, height } = wrap.current.getBoundingClientRect();
      g.width(width).height(height);
      g.cameraPosition({ x: 0, y: 20, z: 280 });
    });

    const onResize = () => {
      if (!wrap.current || !graphRef.current) return;
      const { width, height } = wrap.current.getBoundingClientRect();
      graphRef.current.width(width).height(height);
    };
    window.addEventListener("resize", onResize);
    return () => {
      dead = true;
      window.removeEventListener("resize", onResize);
      graphRef.current?._destructor();
      graphRef.current = null;
    };
    // mount once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    const g = graphRef.current;
    if (!g) return;
    g.graphData({
      nodes: data.nodes.map((n) => ({ ...n })),
      links: data.links.map((l) => ({ ...l })),
    });
    const charge = g.d3Force("charge");
    if (charge && typeof charge.strength === "function") charge.strength(-420);
    const link = g.d3Force("link");
    if (link && typeof link.distance === "function") link.distance(110);
  }, [data]);

  useEffect(() => {
    graphRef.current?.refresh();
  }, [selectedId, assignments, nodeTags]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let last = 0;
    const onDbl = (e: MouseEvent) => {
      const now = performance.now();
      if (now - last < 350 && selectedId && focus) {
        const node = findNode(focus, selectedId) ?? (root ? findNode(root, selectedId) : null);
        if (node?.isDir) setFocus(node.id);
        e.preventDefault();
      }
      last = now;
    };
    el.addEventListener("dblclick", onDbl);
    return () => el.removeEventListener("dblclick", onDbl);
  }, [selectedId, focus, root, setFocus]);

  return (
    <div className="relative h-full min-h-0 w-full">
      <div ref={wrap} className="absolute inset-0 touch-none" />
      {!ready ? (
        <div className="absolute inset-0 flex items-center justify-center text-sm text-muted">
          Opening the graph…
        </div>
      ) : null}
    </div>
  );
}

export function WorkbenchHud() {
  const rootState = useCanopy();
  const root = activeRoot(rootState);
  const focus =
    rootState.focusId && root ? (findNode(root, rootState.focusId) ?? root) : root;
  const selected =
    rootState.selectedId && root ? findNode(root, rootState.selectedId) : null;
  const kids = focus
    ? visibleChildren(focus, {
        excludeSystem: rootState.excludeSystem,
        kinds: rootState.kinds,
        search: rootState.search,
      })
    : [];

  return (
    <div className="pointer-events-none absolute inset-x-0 top-12 z-20 flex justify-center px-3 lg:left-64 lg:right-56">
      <div className="pointer-events-auto max-w-xl rounded-lg border border-line bg-elevated/90 px-4 py-2">
        <p className="font-mono text-[11px] text-teal">{focus?.path ?? "—"}</p>
        {selected ? (
          <p className="mt-1 truncate text-sm text-fg">
            {selected.name}
            <span className="text-muted"> · {formatBytes(selected.size)}</span>
            {selected.isDir ? (
              <span className="text-subtle"> · double-click to enter</span>
            ) : null}
          </p>
        ) : (
          <p className="mt-1 text-sm text-muted">
            {formatBytes(focus?.size ?? 0)} · {kids.length} here · drag to shuffle · arm a
            basket, then tap
          </p>
        )}
      </div>
    </div>
  );
}

export function GatherBar() {
  const gatherIds = useCanopy((s) => s.gatherIds);
  const setGather = useCanopy((s) => s.setGather);
  const root = useCanopy((s) => s.root);
  const selectedId = useCanopy((s) => s.selectedId);
  if (!gatherIds?.length || !root) return null;
  const sample = selectedId ? findNode(root, selectedId) : null;
  const similar = sample ? gatherSimilar(root, sample).length : gatherIds.length;
  return (
    <div className="absolute left-1/2 top-3 z-20 flex -translate-x-1/2 items-center gap-2 rounded-md border border-teal/40 bg-elevated/95 px-3 py-1.5 text-sm">
      <span className="text-teal">Gathered {similar} similar</span>
      <button type="button" className="text-muted hover:text-fg" onClick={() => setGather(null)}>
        Clear
      </button>
    </div>
  );
}
