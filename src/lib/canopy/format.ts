const UNITS = ["B", "KB", "MB", "GB", "TB", "PB"] as const;

export function formatBytes(bytes: number, digits = 1): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes === 0) return "0 B";
  const i = Math.min(UNITS.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const v = bytes / 1024 ** i;
  const d = v >= 100 || i === 0 ? 0 : digits;
  return `${v.toFixed(d)} ${UNITS[i]}`;
}

export function formatCount(n: number): string {
  return n.toLocaleString("en-US");
}

export function formatWhen(ms?: number): string {
  if (!ms) return "—";
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "—";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

export function parseHumanSize(token: string): number | null {
  const m = token.trim().match(/^([\d.]+)\s*([KMGTPE]i?b?)?$/i);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;
  const u = (m[2] ?? "").toUpperCase();
  const mul =
    u.startsWith("P") ? 1024 ** 5 :
    u.startsWith("T") ? 1024 ** 4 :
    u.startsWith("G") ? 1024 ** 3 :
    u.startsWith("M") ? 1024 ** 2 :
    u.startsWith("K") ? 1024 :
    1;
  return n * mul;
}

export function rawToBytes(raw: number, unit: "bytes" | "blocks512" | "blocks1024"): number {
  if (unit === "blocks512") return raw * 512;
  if (unit === "blocks1024") return raw * 1024;
  return raw;
}

export function sessionStamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}
