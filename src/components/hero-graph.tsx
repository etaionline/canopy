import { useEffect, useRef } from "react";

type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  label: string;
};

const SEED: Omit<Body, "x" | "y" | "vx" | "vy">[] = [
  { r: 38, color: "#3b9eff", label: "Home" },
  { r: 28, color: "#2dd4bf", label: "Pictures" },
  { r: 24, color: "#a78bfa", label: "Movies" },
  { r: 22, color: "#fbbf24", label: "Documents" },
  { r: 18, color: "#34d399", label: "Projects" },
  { r: 26, color: "#fb923c", label: "Downloads" },
  { r: 16, color: "#f472b6", label: "Music" },
  { r: 20, color: "#818cf8", label: "Archives" },
  { r: 14, color: "#ff6b6b", label: "Caches" },
  { r: 12, color: "#94a3b8", label: "node_modules" },
  { r: 15, color: "#00f0d0", label: "Keep" },
  { r: 13, color: "#4ade80", label: "Keys" },
  { r: 17, color: "#3b9eff", label: "Library" },
  { r: 11, color: "#fbbf24", label: "Taxes" },
  { r: 19, color: "#a78bfa", label: "ECHO" },
];

const LINKS: [number, number][] = [
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [0, 12],
  [1, 14], [3, 13], [4, 9], [5, 8], [12, 11], [2, 14], [4, 10],
];

export function HeroGraph() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const bodies: Body[] = SEED.map((s, i) => {
      const a = (i / SEED.length) * Math.PI * 2;
      return {
        ...s,
        x: Math.cos(a) * 140,
        y: Math.sin(a) * 90,
        vx: 0,
        vy: 0,
      };
    });

    let raf = 0;
    let running = true;

    const fit = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);

    const step = () => {
      if (!running) return;
      const { width, height } = canvas.getBoundingClientRect();
      const cx = width / 2;
      const cy = height / 2 + 10;

      if (!reduce) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i]!;
          let fx = -a.x * 0.008;
          let fy = -a.y * 0.008;
          for (let j = 0; j < bodies.length; j++) {
            if (i === j) continue;
            const b = bodies[j]!;
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const d2 = dx * dx + dy * dy + 40;
            const d = Math.sqrt(d2);
            const min = a.r + b.r + 18;
            if (d < min) {
              const push = ((min - d) / min) * 0.35;
              fx += (dx / d) * push;
              fy += (dy / d) * push;
            } else {
              fx += (dx / d2) * 28;
              fy += (dy / d2) * 28;
            }
          }
          for (const [ia, ib] of LINKS) {
            if (i !== ia && i !== ib) continue;
            const other = bodies[i === ia ? ib : ia]!;
            const dx = other.x - a.x;
            const dy = other.y - a.y;
            const dist = Math.hypot(dx, dy) || 1;
            const rest = 110;
            const k = (dist - rest) * 0.004;
            fx += (dx / dist) * k;
            fy += (dy / dist) * k;
          }
          a.vx = (a.vx + fx) * 0.92;
          a.vy = (a.vy + fy) * 0.92;
          a.x += a.vx;
          a.y += a.vy;
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 1.25;
      for (const [ia, ib] of LINKS) {
        const a = bodies[ia]!;
        const b = bodies[ib]!;
        ctx.strokeStyle = "rgba(59,158,255,0.28)";
        ctx.beginPath();
        ctx.moveTo(cx + a.x, cy + a.y);
        ctx.lineTo(cx + b.x, cy + b.y);
        ctx.stroke();
      }
      for (const b of bodies) {
        ctx.beginPath();
        ctx.arc(cx + b.x, cy + b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.strokeStyle = "rgba(12,16,21,0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#0c1015";
        ctx.font = `${b.r > 22 ? 600 : 500} ${Math.max(10, Math.min(13, b.r * 0.42))}px Outfit, system-ui`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.label, cx + b.x, cy + b.y);
      }

      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden
    />
  );
}
