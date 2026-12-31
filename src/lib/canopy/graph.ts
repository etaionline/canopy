import type { FileNode } from "./types";
import { KIND_COLORS } from "./types";
import { visibleChildren } from "./filter";
import type { KindFilter } from "./types";

export interface GraphNode {
  id: string;
  name: string;
  path: string;
  val: number;
  color: string;
  isDir: boolean;
  kind: string;
  size: number;
  isHub: boolean;
}

export interface GraphLink {
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
  hidden: number;
}

const MAX_KIDS = 48;

function valFor(size: number, isHub: boolean): number {
  if (isHub) return 18;
  if (size <= 0) return 3;
  return Math.min(16, 3.2 + Math.log2(size + 1) * 0.42);
}

export function graphFromFocus(
  focus: FileNode,
  opts: { excludeSystem: boolean; kinds: KindFilter; search: string },
  extras?: FileNode[],
): GraphData {
  const kids = visibleChildren(focus, opts);
  const shown = kids.slice(0, MAX_KIDS);
  const hidden = Math.max(0, kids.length - shown.length);
  const nodes: GraphNode[] = [
    {
      id: focus.id,
      name: focus.name,
      path: focus.path,
      val: valFor(focus.size, true),
      color: KIND_COLORS.folder,
      isDir: true,
      kind: "folder",
      size: focus.size,
      isHub: true,
    },
  ];
  const links: GraphLink[] = [];
  for (const n of shown) {
    nodes.push({
      id: n.id,
      name: n.name,
      path: n.path,
      val: valFor(n.size, false),
      color: KIND_COLORS[n.kind],
      isDir: n.isDir,
      kind: n.kind,
      size: n.size,
      isHub: false,
    });
    links.push({ source: focus.id, target: n.id });
  }
  if (extras) {
    for (const n of extras) {
      if (nodes.some((x) => x.id === n.id)) continue;
      nodes.push({
        id: n.id,
        name: n.name,
        path: n.path,
        val: valFor(n.size, false),
        color: KIND_COLORS[n.kind],
        isDir: n.isDir,
        kind: n.kind,
        size: n.size,
        isHub: false,
      });
      links.push({ source: focus.id, target: n.id });
    }
  }
  return { nodes, links, hidden };
}
