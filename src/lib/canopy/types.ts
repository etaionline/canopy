export type SizeUnit = "bytes" | "blocks512" | "blocks1024";

export type Kind =
  | "image"
  | "video"
  | "audio"
  | "document"
  | "code"
  | "archive"
  | "disk"
  | "package"
  | "zero"
  | "folder"
  | "other";

export type WarningLevel = "none" | "data" | "secret" | "system";

export type ViewMode = "volume" | "timeline" | "map" | "catalog" | "checkout";

export type BucketId = "maybe" | "throwout" | "relocate" | "keep";

export interface FileNode {
  id: string;
  name: string;
  path: string;
  rawSize: number;
  size: number;
  mtime?: number;
  isDir: boolean;
  children: FileNode[];
  kind: Kind;
  warning: WarningLevel;
  noise: boolean;
}

export interface ParsedEntry {
  rawSize: number;
  mtime?: number;
  path: string;
}

export interface TagDef {
  id: string;
  name: string;
  color: string;
  glyph: "star" | "pin" | "flame" | "drop" | "key" | "hex" | "leaf" | "eye";
}

export interface Assignment {
  nodeId: string;
  bucket: BucketId;
  dest?: string;
  newName?: string;
}

export interface VirtualFolder {
  id: string;
  name: string;
  dest: string;
}

export interface KindFilter {
  image: boolean;
  video: boolean;
  audio: boolean;
  document: boolean;
  code: boolean;
  archive: boolean;
  disk: boolean;
  package: boolean;
  zero: boolean;
  folder: boolean;
  other: boolean;
}

export const KIND_COLORS: Record<Kind, string> = {
  image: "#2dd4bf",
  video: "#a78bfa",
  audio: "#f472b6",
  document: "#fbbf24",
  code: "#34d399",
  archive: "#fb923c",
  disk: "#818cf8",
  package: "#94a3b8",
  zero: "#64748b",
  folder: "#3b9eff",
  other: "#8b9bb0",
};

export const KIND_LABELS: Record<Kind, string> = {
  image: "Images",
  video: "Video",
  audio: "Audio",
  document: "Documents",
  code: "Code",
  archive: "Archives",
  disk: "Disk images",
  package: "Packages",
  zero: "Zero-byte",
  folder: "Folders",
  other: "Other",
};

export const DEFAULT_KIND_FILTER: KindFilter = {
  image: true,
  video: true,
  audio: true,
  document: true,
  code: true,
  archive: true,
  disk: true,
  package: true,
  zero: false,
  folder: true,
  other: true,
};

export const DEFAULT_TAGS: TagDef[] = [
  { id: "keep", name: "Keep", color: "#00f0d0", glyph: "star" },
  { id: "noise", name: "Noise", color: "#8b97a8", glyph: "drop" },
  { id: "hog", name: "Hog", color: "#fb923c", glyph: "flame" },
  { id: "secret", name: "Secret", color: "#ff6b6b", glyph: "key" },
  { id: "review", name: "Review", color: "#fbbf24", glyph: "eye" },
  { id: "photos", name: "Photos", color: "#2dd4bf", glyph: "leaf" },
  { id: "code", name: "Code", color: "#34d399", glyph: "hex" },
];

export const BUCKETS: {
  id: BucketId;
  name: string;
  hint: string;
  locked: boolean;
}[] = [
  { id: "maybe", name: "Maybe", hint: "Not sure yet. Stays out of the script.", locked: true },
  { id: "keep", name: "Keep", hint: "Whitelist. Never staged.", locked: false },
  { id: "relocate", name: "Relocate", hint: "Move to a path you name.", locked: false },
  { id: "throwout", name: "Throw out", hint: "Stage into quarantine. You delete later.", locked: true },
];

export const WARNING_COPY: Record<WarningLevel, string> = {
  none: "",
  data: "Personal data — moving this will take the originals out of place.",
  secret: "Secrets / keys. Staging this is loud on purpose.",
  system: "System path. Staging this can brick the machine. Restore is in the plan.",
};
