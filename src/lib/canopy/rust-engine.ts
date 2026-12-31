import type { FileNode, SizeUnit } from "./types";
import { parseDump } from "./parse";
import { buildTree } from "./tree";

export interface CompileOk {
  engine: string;
  entries: number;
  skipped: number;
  hasTimes: boolean;
  guessedUnit: SizeUnit;
  root: FileNode;
}

type RustJson = CompileOk & { error?: string };

let rustParse: Promise<((text: string) => string) | null> | null = null;

async function loadRust(): Promise<((text: string) => string) | null> {
  if (typeof window === "undefined") return null;
  try {
    const mod = await import("./wasm/canopy_parse.js");
    const wasmUrl = (await import("./wasm/canopy_parse_bg.wasm?url")).default;
    await mod.default({ module_or_path: wasmUrl });
    return mod.parse_dump;
  } catch (err) {
    console.warn("Rust engine unavailable, using TypeScript fallback", err);
    return null;
  }
}

function tsCompile(text: string, unit?: SizeUnit): CompileOk | { error: string } {
  const parsed = parseDump(text);
  if (parsed.entries.length === 0) {
    const preview = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(" · ");
    return {
      error: preview
        ? `Nothing parsed. First lines: ${preview}`
        : "Nothing parsed. Check the dump format — size, optional date, path.",
    };
  }
  const u = unit ?? parsed.guessedUnit;
  return {
    engine: "canopy-parse-ts",
    entries: parsed.entries.length,
    skipped: parsed.skipped,
    hasTimes: parsed.hasTimes,
    guessedUnit: u,
    root: buildTree(parsed.entries, u),
  };
}

export async function compileDump(text: string, unit?: SizeUnit): Promise<CompileOk | { error: string }> {
  if (!rustParse) rustParse = loadRust();
  const parse = await rustParse;
  if (parse) {
    try {
      const data = JSON.parse(parse(text)) as RustJson;
      if (data.error) return { error: data.error };
      if (!data.root) return { error: "Rust engine returned no tree." };
      return {
        engine: data.engine || "canopy-parse-rust",
        entries: data.entries,
        skipped: data.skipped,
        hasTimes: data.hasTimes,
        guessedUnit: unit ?? data.guessedUnit,
        root: data.root,
      };
    } catch (err) {
      console.warn("Rust parse failed, falling back", err);
    }
  }
  return tsCompile(text, unit);
}
