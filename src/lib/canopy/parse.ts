import type { ParsedEntry, SizeUnit } from "./types";
import { parseHumanSize } from "./format";

const TIME = /^(\d+)\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)\s+(\S.*)$/;
const HUMAN_TIME =
  /^([\d.]+)\s*([KMGTPE]i?B?)?\s+(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)\s+(\S.*)$/i;
const BARE = /^(\d+)\s+(.+)$/;
const HUMAN_BARE = /^([\d.]+)\s*([KMGTPE]i?B?)\s+(.+)$/i;

function toMs(date: string, time: string): number {
  const iso = time.length === 5 ? `${date}T${time}:00` : `${date}T${time}`;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? 0 : t;
}

function cleanPath(p: string): string {
  let s = p.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1);
  }
  s = s.replace(/\\ /g, " ");
  if (s.length > 1) s = s.replace(/\/+$/, "");
  return s;
}

function looksLikePath(s: string): boolean {
  if (!s) return false;
  if (s.startsWith("/") || s.startsWith(".") || s.startsWith("~") || s.includes("/") || s.includes("\\")) {
    return true;
  }
  if (/^(Permission denied|du:|find:|stat:|cannot|total)/i.test(s)) return false;
  return s.length > 0 && !/\s{2,}/.test(s);
}

export interface ParseResult {
  entries: ParsedEntry[];
  skipped: number;
  hasTimes: boolean;
  guessedUnit: SizeUnit;
}

export function parseDump(text: string): ParseResult {
  const entries: ParsedEntry[] = [];
  let skipped = 0;
  let hasTimes = false;
  let humanish = 0;

  const lines = text.split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (
      line.startsWith("#") ||
      line.startsWith("total ") ||
      /permission denied/i.test(line) ||
      line.startsWith("du:") ||
      line.startsWith("find:") ||
      line.startsWith("stat:")
    ) {
      skipped += 1;
      continue;
    }

    let hit: ParsedEntry | null = null;

    const t = line.match(TIME);
    if (t) {
      hit = {
        rawSize: Number(t[1]),
        mtime: toMs(t[2], t[3]),
        path: cleanPath(t[4]),
      };
      hasTimes = true;
    } else {
      const ht = line.match(HUMAN_TIME);
      if (ht && ht[2]) {
        const n = parseHumanSize(`${ht[1]}${ht[2]}`);
        if (n != null) {
          hit = { rawSize: n, mtime: toMs(ht[3], ht[4]), path: cleanPath(ht[5]) };
          hasTimes = true;
          humanish += 1;
        }
      }
    }

    if (!hit) {
      const b = line.match(BARE);
      if (b) {
        const path = cleanPath(b[2]);
        if (looksLikePath(path) && !/^\d{4}-\d{2}-\d{2}$/.test(path.split(/\s+/)[0] ?? "")) {
          hit = { rawSize: Number(b[1]), path };
        }
      }
    }

    if (!hit) {
      const hb = line.match(HUMAN_BARE);
      if (hb) {
        const n = parseHumanSize(`${hb[1]}${hb[2]}`);
        const path = cleanPath(hb[3]);
        if (n != null && looksLikePath(path)) {
          hit = { rawSize: n, path };
          humanish += 1;
        }
      }
    }

    if (!hit || !hit.path) {
      skipped += 1;
      continue;
    }
    if (!Number.isFinite(hit.rawSize) || hit.rawSize < 0) {
      skipped += 1;
      continue;
    }
    entries.push(hit);
  }

  const guessedUnit = guessUnit(entries, humanish);
  return { entries, skipped, hasTimes, guessedUnit };
}

function guessUnit(entries: ParsedEntry[], humanish: number): SizeUnit {
  if (humanish > entries.length * 0.3) return "bytes";
  if (entries.length === 0) return "bytes";
  const sizes = entries.map((e) => e.rawSize).filter((s) => s > 0);
  if (sizes.length === 0) return "bytes";
  const dirLike = sizes.filter((s) => s === 64 || s === 96 || s === 128 || s === 160 || s === 256).length;
  if (dirLike > Math.min(12, sizes.length * 0.08)) return "bytes";
  const max = Math.max(...sizes);
  const median = [...sizes].sort((a, b) => a - b)[Math.floor(sizes.length / 2)] ?? 0;
  if (max > 5_000_000) return "bytes";
  if (median < 400 && max < 200_000) return "blocks1024";
  return "bytes";
}
