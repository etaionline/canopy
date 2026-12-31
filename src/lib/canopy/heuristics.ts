import type { FileNode, Kind, WarningLevel } from "./types";

const IMAGE = new Set(["jpg", "jpeg", "png", "gif", "webp", "heic", "heif", "tif", "tiff", "raw", "cr2", "nef", "dng", "bmp", "svg", "psd", "ai"]);
const VIDEO = new Set(["mp4", "mov", "mkv", "avi", "webm", "m4v", "wmv", "mpg", "mpeg", "m2ts"]);
const AUDIO = new Set(["mp3", "wav", "flac", "aac", "aiff", "ogg", "m4a", "wma", "aif"]);
const DOC = new Set(["pdf", "doc", "docx", "txt", "rtf", "md", "pages", "odt", "xls", "xlsx", "csv", "ppt", "pptx", "key", "numbers"]);
const CODE = new Set(["js", "ts", "tsx", "jsx", "py", "rs", "go", "c", "h", "cpp", "cc", "java", "rb", "php", "swift", "kt", "cs", "sh", "zsh", "sql", "html", "css", "scss", "json", "yml", "yaml", "toml", "lock", "vue", "svelte"]);
const ARCHIVE = new Set(["zip", "tar", "gz", "tgz", "bz2", "xz", "7z", "rar", "zst"]);
const DISK = new Set(["dmg", "iso", "img", "vmdk", "qcow2", "vdi", "sparseimage", "sparsebundle"]);
const PKG = new Set(["pkg", "deb", "rpm", "apk", "ipa", "appx", "msi", "exe"]);

const NOISE_RE =
  /(^|\/)(node_modules|\.git|__pycache__|\.cache|Caches|DerivedData|\.Trash|Trash|\.next|dist|build|target|Pods|\.gradle|\.npm|\.yarn|Library\/Caches|linux-headers[^/]*|CommandLineTools|Library\/Developer)(\/|$)/i;

const SYSTEM_RE =
  /^\/(usr|bin|sbin|System|etc|proc|dev|boot|lib|lib64|opt\/local|Windows|Windows\/System32)(\/|$)/i;

const SYSTEM_MORE_RE =
  /^\/(Library\/Developer|System\/Library|usr\/src|usr\/lib|usr\/include)(\/|$)/i;

const SECRET_RE =
  /(^|\/)(\.ssh|\.gnupg|\.aws|\.kube|\.docker\/config|\.env|\.env\.[^/]+|id_rsa|id_ed25519|.*\.(pem|p12|key|keystore|kdbx)$|login\.keychain)/i;

const DATA_RE =
  /(^|\/)(Documents|Pictures|Photos|Movies|Music|Desktop|Downloads|Library\/Mail)(\/|$)/i;

export function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  if (i <= 0) return "";
  return name.slice(i + 1).toLowerCase();
}

export function kindOf(name: string, isDir: boolean, size: number): Kind {
  if (isDir) return "folder";
  if (size === 0) return "zero";
  const ext = extOf(name);
  if (IMAGE.has(ext)) return "image";
  if (VIDEO.has(ext)) return "video";
  if (AUDIO.has(ext)) return "audio";
  if (DOC.has(ext)) return "document";
  if (CODE.has(ext)) return "code";
  if (ARCHIVE.has(ext)) return "archive";
  if (DISK.has(ext)) return "disk";
  if (PKG.has(ext)) return "package";
  return "other";
}

export function warningOf(path: string): WarningLevel {
  if (SYSTEM_RE.test(path) || SYSTEM_MORE_RE.test(path)) return "system";
  if (SECRET_RE.test(path)) return "secret";
  if (DATA_RE.test(path)) return "data";
  return "none";
}

export function isSystemPath(path: string): boolean {
  return warningOf(path) === "system" || SYSTEM_MORE_RE.test(path);
}

export function isNoisePath(path: string): boolean {
  return NOISE_RE.test(path);
}

export function hogThreshold(total: number): number {
  return Math.max(80 * 1024 * 1024, total * 0.08);
}

export function suggestTags(node: FileNode, total: number): string[] {
  const tags: string[] = [];
  if (node.warning === "secret") tags.push("secret");
  if (node.noise) tags.push("noise");
  if (node.size >= hogThreshold(total) && (!node.isDir || node.path.split("/").filter(Boolean).length <= 4)) {
    tags.push("hog");
  }
  if (node.warning === "data" && node.kind === "image") tags.push("photos");
  if (node.kind === "code" || node.name === "node_modules") tags.push("code");
  if (node.warning === "data" && node.kind !== "folder") tags.push("keep");
  return tags;
}

export function suggestFolders(node: FileNode): string[] {
  const out: string[] = [];
  if (node.kind === "image") out.push("~/Pictures/Inbox", "~/Archive/Photos");
  if (node.kind === "video") out.push("~/Movies/Inbox");
  if (node.kind === "audio") out.push("~/Music/Inbox");
  if (node.kind === "document") out.push("~/Documents/Inbox");
  if (node.kind === "code" || node.name === "node_modules") out.push("~/Projects/Archive");
  if (node.kind === "archive" || node.kind === "disk") out.push("~/Archive/Disks");
  if (node.noise) out.push("~/Canopy-Quarantine/noise");
  if (node.kind === "package") out.push("~/Downloads/Installers");
  out.push(`~/Sorted/${node.name}`);
  return [...new Set(out)];
}

export function gatherSimilar(root: FileNode, node: FileNode, cap = 80): FileNode[] {
  const ext = extOf(node.name);
  const hits: FileNode[] = [];
  walk(root, (n) => {
    if (n.id === node.id) return;
    if (ext && !n.isDir && extOf(n.name) === ext) hits.push(n);
    else if (!ext && n.kind === node.kind && n.kind !== "folder" && n.kind !== "other") hits.push(n);
    else if (node.noise && n.noise && n.isDir && n.path.split("/").filter(Boolean).length <= 4) hits.push(n);
  });
  hits.sort((a, b) => b.size - a.size);
  return hits.slice(0, cap);
}

export function walk(node: FileNode, fn: (n: FileNode, depth: number) => void, depth = 0): void {
  fn(node, depth);
  for (const c of node.children) walk(c, fn, depth + 1);
}

export function findNode(root: FileNode, id: string): FileNode | null {
  if (root.id === id) return root;
  for (const c of root.children) {
    const hit = findNode(c, id);
    if (hit) return hit;
  }
  return null;
}

export function parentPath(path: string): string {
  const i = path.lastIndexOf("/");
  if (i <= 0) return path.startsWith("/") ? "/" : "";
  return path.slice(0, i) || "/";
}

export function basename(path: string): string {
  const clean = path.replace(/\/+$/, "");
  const i = clean.lastIndexOf("/");
  return i >= 0 ? clean.slice(i + 1) : clean;
}

export function countFiles(node: FileNode): number {
  if (!node.isDir) return 1;
  let n = 0;
  for (const c of node.children) n += countFiles(c);
  return n;
}
