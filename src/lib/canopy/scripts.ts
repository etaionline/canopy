import type { Assignment, FileNode } from "./types";
import { findNode } from "./heuristics";
import { sessionStamp } from "./format";

export interface PlanItem {
  node: FileNode;
  assignment: Assignment;
  originalPath: string;
  stagedName: string;
}

export function planItems(
  root: FileNode,
  assignments: Record<string, Assignment>,
): PlanItem[] {
  const items: PlanItem[] = [];
  for (const a of Object.values(assignments)) {
    if (a.bucket === "keep" || a.bucket === "maybe") continue;
    const node = findNode(root, a.nodeId);
    if (!node) continue;
    items.push({
      node,
      assignment: a,
      originalPath: node.path,
      stagedName: a.newName?.trim() || node.name,
    });
  }
  return items.sort((a, b) => a.originalPath.localeCompare(b.originalPath));
}

function shQuote(s: string): string {
  if (s.startsWith("~/")) {
    return `"$HOME/${s.slice(2).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  }
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

export function stageScript(opts: {
  items: PlanItem[];
  session: string;
  quarantine: string;
}): string {
  const { items, session, quarantine } = opts;
  const lines: string[] = [
    "#!/usr/bin/env bash",
    "set -euo pipefail",
    `# Canopy stage — ${session}`,
    `# Moves only. Does not delete. Soak, review, then you rm the quarantine folder.`,
    `STAGE=${shQuote(quarantine)}`,
    `mkdir -p "$STAGE"`,
    `MANIFEST="$STAGE/MANIFEST.txt"`,
    `echo "session ${session}" > "$MANIFEST"`,
    "",
  ];

  for (const it of items) {
    const src = it.originalPath;
    if (it.assignment.bucket === "relocate" && it.assignment.dest) {
      const destDir = it.assignment.dest.replace(/\/+$/, "");
      const dest = `${destDir}/${it.stagedName}`;
      lines.push(`# relocate → ${dest}`);
      lines.push(`mkdir -p ${shQuote(destDir)}`);
      lines.push(`mv -n -- ${shQuote(src)} ${shQuote(dest)}`);
      lines.push(`echo ${shQuote(`MOVE\t${src}\t${dest}`)} >> "$MANIFEST"`);
    } else {
      const rel = it.originalPath.replace(/^\//, "");
      const parent = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
      const destParent = parent ? `$STAGE/${parent}` : "$STAGE";
      lines.push(`# throw out → quarantine ${src}`);
      lines.push(`mkdir -p ${shQuote(parent ? `${opts.quarantine}/${parent}` : opts.quarantine)}`);
      lines.push(`mv -n -- ${shQuote(src)} "${destParent}/${it.stagedName}"`);
      lines.push(`echo ${shQuote(`STAGE\t${src}\t${parent}/${it.stagedName}`)} >> "$MANIFEST"`);
    }
    lines.push("");
  }

  lines.push(`echo "Staged. Soak the machine. Review with:"`);
  lines.push(`echo "  ls -la ${shQuote(quarantine)}"`);
  lines.push(`echo "  du -sh ${shQuote(quarantine)}"`);
  lines.push(`echo "Restore with the matching restore script if anything broke."`);
  return lines.join("\n") + "\n";
}

export function restoreScript(opts: {
  items: PlanItem[];
  session: string;
  quarantine: string;
}): string {
  const { items, session, quarantine } = opts;
  const lines: string[] = [
    "#!/usr/bin/env bash",
    "set -euo pipefail",
    `# Canopy restore — reverse of ${session}`,
    `STAGE=${shQuote(quarantine)}`,
    "",
  ];
  for (const it of [...items].reverse()) {
    const src = it.originalPath;
    const parent = src.includes("/") ? src.slice(0, src.lastIndexOf("/")) : "/";
    if (it.assignment.bucket === "relocate" && it.assignment.dest) {
      const destDir = it.assignment.dest.replace(/\/+$/, "");
      const dest = `${destDir}/${it.stagedName}`;
      lines.push(`mkdir -p ${shQuote(parent)}`);
      lines.push(`mv -n -- ${shQuote(dest)} ${shQuote(src)}`);
    } else {
      const rel = it.originalPath.replace(/^\//, "");
      const relParent = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
      const staged = relParent
        ? `${quarantine}/${relParent}/${it.stagedName}`
        : `${quarantine}/${it.stagedName}`;
      lines.push(`mkdir -p ${shQuote(parent)}`);
      lines.push(`mv -n -- ${shQuote(staged)} ${shQuote(src)}`);
    }
  }
  lines.push(`echo "Restored. Quarantine folder may now be empty."`);
  return lines.join("\n") + "\n";
}

export function reviewCommands(quarantine: string): string[] {
  return [
    `ls -la ${quarantine}`,
    `du -sh ${quarantine}`,
    `find ${quarantine} -maxdepth 3 | head -n 80`,
  ];
}

export function deleteCommand(quarantine: string): string {
  return `rm -rf ${quarantine}`;
}

export function defaultQuarantine(session = sessionStamp()): string {
  return `~/Canopy-Quarantine/${session}`;
}

export function soakNotes(): string[] {
  return [
    "Run the stage script on the machine that produced the dump.",
    "Use the machine the way you normally do — open the apps that lived in those paths.",
    "If something is missing or broken, run the restore script immediately.",
    "If the soak is clean, list the quarantine, look with your own eyes, then delete that one folder.",
  ];
}
