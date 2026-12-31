import type { FileNode, ParsedEntry, SizeUnit } from "./types";
import { rawToBytes } from "./format";
import { basename, isNoisePath, kindOf, warningOf } from "./heuristics";

function normalizePath(p: string): string {
  let s = p.replace(/\/{2,}/g, "/");
  if (s.length > 1) s = s.replace(/\/+$/, "");
  return s || "/";
}

function commonPrefix(paths: string[]): string {
  if (paths.length === 0) return "/";
  const split = paths.map((p) => p.split("/").filter((s, i) => s || i === 0));
  const first = split[0] ?? [];
  let i = 0;
  while (i < first.length) {
    const part = first[i];
    if (split.every((s) => s[i] === part)) i += 1;
    else break;
  }
  if (i === 0) return "/";
  const joined = first.slice(0, i).join("/");
  return joined.startsWith("/") ? joined : `/${joined}`;
}

export function buildTree(entries: ParsedEntry[], unit: SizeUnit): FileNode {
  const map = new Map<string, FileNode>();

  const ensure = (path: string, isDir: boolean): FileNode => {
    const p = normalizePath(path);
    const existing = map.get(p);
    if (existing) {
      if (isDir) existing.isDir = true;
      return existing;
    }
    const node: FileNode = {
      id: p,
      name: p === "/" ? "/" : basename(p) || p,
      path: p,
      rawSize: 0,
      size: 0,
      isDir,
      children: [],
      kind: "other",
      warning: "none",
      noise: false,
    };
    map.set(p, node);
    return node;
  };

  const paths = entries.map((e) => normalizePath(e.path));
  const pathSet = new Set(paths);

  for (const p of paths) {
    const parts = p.split("/");
    let acc = p.startsWith("/") ? "" : "";
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (i === 0 && part === "") {
        acc = "/";
        ensure("/", true);
        continue;
      }
      acc = acc === "/" ? `/${part}` : acc ? `${acc}/${part}` : part;
      ensure(acc, true);
    }
    const leafIsDir = [...pathSet].some((other) => other !== p && other.startsWith(`${p}/`));
    ensure(p, leafIsDir);
  }

  for (const e of entries) {
    const p = normalizePath(e.path);
    const node = ensure(p, false);
    node.rawSize = Math.max(node.rawSize, e.rawSize);
    node.size = rawToBytes(node.rawSize, unit);
    if (e.mtime && (!node.mtime || e.mtime > node.mtime)) node.mtime = e.mtime;
  }

  for (const node of map.values()) {
    const parent = parentOf(node.path);
    if (!parent || parent === node.path) continue;
    const pNode = map.get(parent) ?? ensure(parent, true);
    if (!pNode.children.includes(node)) pNode.children.push(node);
  }

  for (const node of map.values()) {
    node.children.sort((a, b) => b.size - a.size || a.name.localeCompare(b.name));
  }

  const prefix = commonPrefix(paths);
  let root = map.get(prefix) ?? map.get("/") ?? null;
  if (!root) {
    const tops = [...map.values()].filter((n) => {
      const p = parentOf(n.path);
      return !p || !map.has(p);
    });
    root = {
      id: "{snapshot}",
      name: "snapshot",
      path: "{snapshot}",
      rawSize: 0,
      size: 0,
      isDir: true,
      children: tops,
      kind: "folder",
      warning: "none",
      noise: false,
    };
  }

  finalize(root);
  return root;
}

function parentOf(path: string): string | null {
  if (path === "/" || path === "") return null;
  const i = path.lastIndexOf("/");
  if (i < 0) return null;
  if (i === 0) return "/";
  return path.slice(0, i);
}

function finalize(node: FileNode): number {
  if (node.children.length > 0) node.isDir = true;
  let sum = 0;
  let latest = node.mtime ?? 0;
  for (const c of node.children) {
    sum += finalize(c);
    if (c.mtime && c.mtime > latest) latest = c.mtime;
  }
  if (node.isDir) {
    node.size = Math.max(node.size, sum);
    if (latest) node.mtime = latest;
  }
  node.kind = kindOf(node.name, node.isDir, node.size);
  node.warning = warningOf(node.path);
  node.noise = isNoisePath(node.path);
  return node.size;
}

export function applyUnit(root: FileNode, unit: SizeUnit): FileNode {
  const clone = structuredClone(root) as FileNode;
  const rec = (n: FileNode) => {
    if (!n.isDir || n.children.length === 0) n.size = rawToBytes(n.rawSize, unit);
    for (const c of n.children) rec(c);
  };
  rec(clone);
  const reroll = (n: FileNode): number => {
    let sum = 0;
    for (const c of n.children) sum += reroll(c);
    if (n.isDir && n.children.length) n.size = Math.max(rawToBytes(n.rawSize, unit), sum);
    return n.size;
  };
  reroll(clone);
  return clone;
}
