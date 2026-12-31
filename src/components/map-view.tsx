import { useEffect, useMemo, useRef } from "react";
import { KIND_COLORS, type FileNode } from "@/lib/canopy/types";
import { visibleChildren } from "@/lib/canopy/filter";
import { findNode } from "@/lib/canopy/heuristics";
import { activeRoot, useCanopy } from "@/lib/canopy/store";
import { formatBytes } from "@/lib/canopy/format";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  node: FileNode;
}

export function MapView() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const store = useCanopy();
  const root = activeRoot(store);
  const focus = store.focusId && root ? findNode(root, store.focusId) ?? root : root;
  const opts = {
    excludeSystem: store.excludeSystem,
    kinds: store.kinds,
    search: store.search,
  };
  const kids = useMemo(
    () => (focus ? visibleChildren(focus, opts) : []),
    [focus, store.excludeSystem, store.kinds, store.search],
  );
  const rectsRef = useRef<Rect[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !focus) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#07080a";
      ctx.fillRect(0, 0, w, h);
      const pad = 12;
      const rects = squarify(kids, pad, pad, w - pad * 2, h - pad * 2 - 48);
      rectsRef.current = rects;
      for (const r of rects) {
        const selected = store.selectedId === r.node.id;
        ctx.fillStyle = KIND_COLORS[r.node.kind];
        ctx.globalAlpha = selected ? 1 : 0.88;
        roundRect(ctx, r.x, r.y, r.w, r.h, 6);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = selected ? "#5ee0d0" : "rgba(7,8,10,0.45)";
        ctx.lineWidth = selected ? 2 : 1;
        ctx.stroke();
        if (r.w > 64 && r.h > 28) {
          ctx.fillStyle = "#07080a";
          ctx.font = "500 12px Outfit, sans-serif";
          ctx.fillText(clip(ctx, r.node.name, r.w - 12), r.x + 8, r.y + 18);
          ctx.fillStyle = "rgba(7,8,10,0.7)";
          ctx.font = "11px IBM Plex Mono, monospace";
          ctx.fillText(formatBytes(r.node.size), r.x + 8, r.y + 34);
        }
      }
      ctx.fillStyle = "#c4a574";
      ctx.font = "11px IBM Plex Mono, monospace";
      ctx.fillText(focus.path, pad, h - 20);
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [kids, focus, store.selectedId]);

  return (
    <div className="relative h-full w-full">
      <canvas
        ref={canvasRef}
        className="h-full w-full"
        onClick={(e) => {
          const canvas = canvasRef.current;
          if (!canvas) return;
          const r = canvas.getBoundingClientRect();
          const x = e.clientX - r.left;
          const y = e.clientY - r.top;
          const hit = [...rectsRef.current].reverse().find((box) => x >= box.x && y >= box.y && x <= box.x + box.w && y <= box.y + box.h);
          if (hit) {
            store.select(hit.node.id);
            if (e.detail > 1 && hit.node.isDir) store.setFocus(hit.node.id);
          }
        }}
      />
    </div>
  );
}

function clip(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let s = text;
  while (s.length && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s}…`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function squarify(nodes: FileNode[], x: number, y: number, w: number, h: number): Rect[] {
  const items = nodes.filter((n) => n.size > 0);
  const total = items.reduce((s, n) => s + n.size, 0) || 1;
  return layout(items, total, x, y, w, h);
}

function layout(items: FileNode[], total: number, x: number, y: number, w: number, h: number): Rect[] {
  if (!items.length || w < 2 || h < 2) return [];
  const vertical = w >= h;
  let acc = 0;
  const out: Rect[] = [];
  for (const n of items) {
    const frac = n.size / total;
    if (vertical) {
      const ww = frac * w;
      out.push({ x: x + acc, y, w: ww, h, node: n });
      acc += ww;
    } else {
      const hh = frac * h;
      out.push({ x, y: y + acc, w, h: hh, node: n });
      acc += hh;
    }
  }
  return out;
}
