import type { FileNode, KindFilter } from "./types";
import { isSystemPath } from "./heuristics";

export function nodeVisible(
  node: FileNode,
  opts: { excludeSystem: boolean; kinds: KindFilter; search: string },
): boolean {
  if (opts.excludeSystem && isSystemPath(node.path)) return false;
  if (node.isDir) {
    if (!opts.kinds.folder && !node.children.some((c) => nodeVisible(c, opts))) return false;
  } else if (!opts.kinds[node.kind]) {
    return false;
  }
  const q = opts.search.trim().toLowerCase();
  if (!q) return true;
  if (node.path.toLowerCase().includes(q) || node.name.toLowerCase().includes(q)) return true;
  if (node.isDir) return node.children.some((c) => nodeVisible(c, opts));
  return false;
}

export function visibleChildren(
  node: FileNode,
  opts: { excludeSystem: boolean; kinds: KindFilter; search: string },
): FileNode[] {
  return node.children.filter((c) => nodeVisible(c, opts));
}

export function flattenVisible(
  node: FileNode,
  opts: { excludeSystem: boolean; kinds: KindFilter; search: string },
  acc: FileNode[] = [],
): FileNode[] {
  if (!nodeVisible(node, opts)) return acc;
  acc.push(node);
  if (node.isDir) {
    for (const c of node.children) flattenVisible(c, opts, acc);
  }
  return acc;
}

export function timedLeaves(
  node: FileNode,
  opts: { excludeSystem: boolean; kinds: KindFilter; search: string },
  acc: FileNode[] = [],
): FileNode[] {
  if (!nodeVisible(node, opts)) return acc;
  if (!node.isDir && node.mtime) acc.push(node);
  for (const c of node.children) timedLeaves(c, opts, acc);
  return acc;
}
