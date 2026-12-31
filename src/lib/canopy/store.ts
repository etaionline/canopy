import { create } from "zustand";
import type {
  Assignment,
  BucketId,
  FileNode,
  KindFilter,
  SizeUnit,
  TagDef,
  ViewMode,
  VirtualFolder,
} from "./types";
import { DEFAULT_KIND_FILTER, DEFAULT_TAGS } from "./types";
import { applyUnit } from "./tree";
import { findNode, hogThreshold, suggestTags, walk } from "./heuristics";
import { defaultQuarantine } from "./scripts";
import { sessionStamp } from "./format";
import { compileDump } from "./rust-engine";

export interface CanopyState {
  root: FileNode | null;
  sourceLabel: string;
  unit: SizeUnit;
  hasTimes: boolean;
  skipped: number;
  parsedCount: number;
  engine: string;
  view: ViewMode;
  focusId: string | null;
  selectedId: string | null;
  tags: TagDef[];
  nodeTags: Record<string, string[]>;
  assignments: Record<string, Assignment>;
  excludeSystem: boolean;
  kinds: KindFilter;
  search: string;
  isolateStack: string[];
  session: string;
  quarantine: string;
  parseError: string | null;
  ingesting: boolean;
  ingestNote: string | null;
  armedBasket: BucketId | null;
  armedTag: string | null;
  virtualFolders: VirtualFolder[];
  gatherIds: string[] | null;
  relocateLabel: string;
  keepLabel: string;
  ingest: (text: string, label: string, unit?: SizeUnit) => void;
  setView: (v: ViewMode) => void;
  setFocus: (id: string | null) => void;
  select: (id: string | null) => void;
  setSearch: (q: string) => void;
  setExcludeSystem: (v: boolean) => void;
  toggleKind: (k: keyof KindFilter) => void;
  setUnit: (u: SizeUnit) => void;
  assign: (nodeId: string, bucket: BucketId | null, dest?: string) => void;
  rename: (nodeId: string, name: string) => void;
  setDest: (nodeId: string, dest: string) => void;
  toggleTag: (nodeId: string, tagId: string) => void;
  addTag: (tag: TagDef) => void;
  isolate: (id: string) => void;
  popIsolate: () => void;
  reset: () => void;
  setQuarantine: (p: string) => void;
  armBasket: (id: BucketId | null) => void;
  armTag: (id: string | null) => void;
  addVirtualFolder: (name: string, dest: string) => void;
  setGather: (ids: string[] | null) => void;
  setBasketLabel: (id: "relocate" | "keep", label: string) => void;
  tapNode: (id: string) => void;
}

function autoTagTree(root: FileNode): Record<string, string[]> {
  const tags: Record<string, string[]> = {};
  const thresh = hogThreshold(root.size);
  walk(root, (n) => {
    const s = suggestTags(n, root.size);
    if (n.size >= thresh && n.isDir && n.children.length && n.path.split("/").filter(Boolean).length <= 3) {
      if (!s.includes("hog")) s.push("hog");
    }
    if (s.length) tags[n.id] = s;
  });
  return tags;
}

function fromCompile(
  data: {
    engine: string;
    entries: number;
    skipped: number;
    hasTimes: boolean;
    guessedUnit: SizeUnit;
    root: FileNode;
  },
  label: string,
) {
  const session = sessionStamp();
  return {
    root: data.root,
    sourceLabel: label,
    unit: data.guessedUnit,
    hasTimes: data.hasTimes,
    skipped: data.skipped,
    parsedCount: data.entries,
    engine: data.engine,
    view: "volume" as const,
    focusId: data.root.id,
    selectedId: null,
    nodeTags: autoTagTree(data.root),
    assignments: {},
    isolateStack: [],
    session,
    quarantine: defaultQuarantine(session),
    parseError: null,
    search: "",
    gatherIds: null,
    armedBasket: null,
    armedTag: null,
    virtualFolders: [
      { id: "vf-docs", name: "Documents", dest: "~/Documents/Inbox" },
      { id: "vf-pix", name: "Pictures", dest: "~/Pictures/Inbox" },
      { id: "vf-arch", name: "Archive", dest: "~/Archive" },
    ],
    ingesting: false,
    ingestNote: null,
  };
}

export const useCanopy = create<CanopyState>((set, get) => {
  const boot = sessionStamp();
  return {
    root: null,
    sourceLabel: "",
    unit: "bytes",
    hasTimes: false,
    skipped: 0,
    parsedCount: 0,
    engine: "",
    view: "volume",
    focusId: null,
    selectedId: null,
    tags: DEFAULT_TAGS,
    nodeTags: {},
    assignments: {},
    excludeSystem: true,
    kinds: { ...DEFAULT_KIND_FILTER },
    search: "",
    isolateStack: [],
    session: boot,
    quarantine: defaultQuarantine(boot),
    parseError: null,
    ingesting: false,
    ingestNote: null,
    armedBasket: null,
    armedTag: null,
    virtualFolders: [],
    gatherIds: null,
    relocateLabel: "Relocate",
    keepLabel: "Keep",

    ingest: (text, label, unit) => {
      set({ ingesting: true, ingestNote: "Rust engine…", parseError: null });
      void compileDump(text, unit)
        .then((result) => {
          if ("error" in result) {
            set({ ingesting: false, ingestNote: null, parseError: result.error });
            return;
          }
          set(fromCompile(result, label));
        })
        .catch((err: unknown) => {
          set({
            ingesting: false,
            ingestNote: null,
            parseError: err instanceof Error ? err.message : "Parse failed.",
          });
        });
    },

    setView: (view) => set({ view }),
    setFocus: (focusId) => set({ focusId, gatherIds: null }),
    select: (selectedId) => set({ selectedId }),
    setSearch: (search) => set({ search }),
    setExcludeSystem: (excludeSystem) => set({ excludeSystem }),
    toggleKind: (k) => set((s) => ({ kinds: { ...s.kinds, [k]: !s.kinds[k] } })),
    setUnit: (unit) => {
      const { root } = get();
      if (!root) {
        set({ unit });
        return;
      }
      set({ unit, root: applyUnit(root, unit) });
    },
    assign: (nodeId, bucket, dest) =>
      set((s) => {
        const next = { ...s.assignments };
        if (!bucket) delete next[nodeId];
        else
          next[nodeId] = {
            nodeId,
            bucket,
            dest: dest ?? (bucket === "relocate" ? next[nodeId]?.dest : undefined),
            newName: next[nodeId]?.newName,
          };
        return { assignments: next };
      }),
    rename: (nodeId, name) =>
      set((s) => {
        const cur = s.assignments[nodeId];
        if (!cur) return s;
        return { assignments: { ...s.assignments, [nodeId]: { ...cur, newName: name } } };
      }),
    setDest: (nodeId, dest) =>
      set((s) => {
        const cur = s.assignments[nodeId];
        if (!cur) return { assignments: { ...s.assignments, [nodeId]: { nodeId, bucket: "relocate", dest } } };
        return { assignments: { ...s.assignments, [nodeId]: { ...cur, dest, bucket: "relocate" } } };
      }),
    toggleTag: (nodeId, tagId) =>
      set((s) => {
        const cur = s.nodeTags[nodeId] ?? [];
        const has = cur.includes(tagId);
        const next = has ? cur.filter((t) => t !== tagId) : [...cur, tagId];
        return { nodeTags: { ...s.nodeTags, [nodeId]: next } };
      }),
    addTag: (tag) => set((s) => ({ tags: [...s.tags, tag] })),
    isolate: (id) => {
      const { root, isolateStack } = get();
      if (!root) return;
      const node = findNode(root, id);
      if (!node) return;
      set({
        isolateStack: [...isolateStack, id],
        focusId: id,
        selectedId: id,
        view: "volume",
        gatherIds: null,
      });
    },
    popIsolate: () =>
      set((s) => {
        const stack = s.isolateStack.slice(0, -1);
        const focusId = stack[stack.length - 1] ?? s.root?.id ?? null;
        return { isolateStack: stack, focusId, gatherIds: null };
      }),
    reset: () =>
      set({
        root: null,
        sourceLabel: "",
        parseError: null,
        assignments: {},
        nodeTags: {},
        isolateStack: [],
        focusId: null,
        selectedId: null,
        search: "",
        view: "volume",
        gatherIds: null,
        armedBasket: null,
        armedTag: null,
        ingesting: false,
        ingestNote: null,
        parsedCount: 0,
        engine: "",
      }),
    setQuarantine: (quarantine) => set({ quarantine }),
    armBasket: (armedBasket) => set({ armedBasket, armedTag: armedBasket ? null : get().armedTag }),
    armTag: (armedTag) => set({ armedTag, armedBasket: armedTag ? null : get().armedBasket }),
    addVirtualFolder: (name, dest) =>
      set((s) => ({
        virtualFolders: [
          ...s.virtualFolders,
          { id: `vf-${Date.now()}`, name: name.trim() || "New folder", dest: dest.trim() || `~/${name.trim()}` },
        ],
      })),
    setGather: (gatherIds) => set({ gatherIds, view: "volume" }),
    setBasketLabel: (id, label) =>
      set(id === "relocate" ? { relocateLabel: label } : { keepLabel: label }),
    tapNode: (id) => {
      const s = get();
      if (s.armedBasket) {
        s.assign(id, s.armedBasket);
        s.select(id);
        return;
      }
      if (s.armedTag) {
        s.toggleTag(id, s.armedTag);
        s.select(id);
        return;
      }
      s.select(id);
    },
  };
});

export function activeRoot(state: Pick<CanopyState, "root" | "isolateStack">): FileNode | null {
  if (!state.root) return null;
  if (!state.isolateStack.length) return state.root;
  const id = state.isolateStack[state.isolateStack.length - 1];
  return (id ? findNode(state.root, id) : state.root) ?? state.root;
}
