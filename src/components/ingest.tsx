import { useCallback, useRef, useState } from "react";
import { ClipboardCopy, FolderInput, HardDrive, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COMMANDS, SAMPLE_META, sampleDump, type SampleId } from "@/lib/canopy/samples";
import { useCanopy } from "@/lib/canopy/store";
import { cn } from "@/lib/utils";
import { HeroGraph } from "@/components/hero-graph";

export function Ingest() {
  const ingest = useCanopy((s) => s.ingest);
  const parseError = useCanopy((s) => s.parseError);
  const ingesting = useCanopy((s) => s.ingesting);
  const ingestNote = useCanopy((s) => s.ingestNote);
  const [text, setText] = useState("");
  const [drag, setDrag] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(
    (raw: string, label: string) => {
      ingest(raw, label);
    },
    [ingest],
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDrag(false);
    const file = e.dataTransfer.files[0];
    if (!file) return;
    void file.text().then((t) => load(t, file.name));
  };

  const copy = async (id: string, cmd: string) => {
    await navigator.clipboard.writeText(cmd);
    setCopied(id);
    window.setTimeout(() => setCopied(null), 1400);
  };

  return (
    <div className="relative min-h-dvh overflow-hidden bg-void text-fg">
      <HeroGraph />
      <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col px-4 py-8 sm:px-8 sm:py-12">
        <header className="mb-8 max-w-xl">
          <p className="font-mono text-[11px] tracking-[0.28em] text-teal uppercase">Disk graph</p>
          <h1 className="mt-2 font-display text-5xl font-semibold tracking-[-0.03em] text-fg sm:text-6xl">
            Canopy
          </h1>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-muted">
            Feed it a <span className="font-mono text-teal">du</span> dump. Watch the disk bloom
            into bubbles. Sort into baskets. Export a stage script you run yourself.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={onDrop}
            className={cn(
              "glass rounded-xl border border-line p-4 sm:p-6",
              drag && "border-teal/60",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-medium text-fg">Drop the whole snapshot</h2>
                <p className="mt-1 text-sm text-muted">
                  One file, once. Then you have the picture — not a back-and-forth with{" "}
                  <span className="font-mono">du</span>.
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="size-4" />
                Drop file
              </Button>
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept=".txt,.du,.log,.out,*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void f.text().then((t) => load(t, f.name));
                }}
              />
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="0 2026-07-31 20:56 /path/to/file"
              className="mt-4 h-40 w-full resize-y rounded-md border border-line bg-void/80 px-3 py-2 font-mono text-xs text-fg placeholder:text-subtle focus-visible:outline-2 focus-visible:outline-teal"
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                variant="teal"
                onClick={() => load(text, "pasted dump")}
                disabled={!text.trim() || ingesting}
              >
                <FolderInput className="size-4" />
                {ingesting ? ingestNote ?? "Reading…" : "Open dump"}
              </Button>
              {parseError ? <p className="text-sm text-danger">{parseError}</p> : null}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <p className="text-xs uppercase tracking-[0.18em] text-muted">Try a live disk</p>
            {(Object.keys(SAMPLE_META) as SampleId[]).map((id) => {
              const meta = SAMPLE_META[id];
              return (
                <button
                  key={id}
                  type="button"
                  disabled={ingesting}
                  onClick={() => load(sampleDump(id), meta.title)}
                  className="glass rounded-xl border border-line p-4 text-left transition hover:border-teal/50"
                >
                  <p className="font-medium text-fg">{meta.title}</p>
                  <p className="mt-1 text-sm text-muted">{meta.blurb}</p>
                </button>
              );
            })}
          </div>
        </div>

        <section className="mt-8 glass max-w-3xl rounded-xl border border-line p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2 text-sm text-fg">
            <HardDrive className="size-4 text-teal" />
            Copy a command, run it on the machine, paste the file back here.
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries({
              linuxFull: { label: "Linux full", cmd: COMMANDS.linuxFull },
              linuxSurface: { label: "Linux surface", cmd: COMMANDS.linuxSurface },
              macFull: { label: "macOS full", cmd: COMMANDS.macFull },
              macSurface: { label: "macOS surface", cmd: COMMANDS.macSurface },
            }).map(([id, { label, cmd }]) => (
              <button
                key={id}
                type="button"
                onClick={() => void copy(id, cmd)}
                className="flex items-start gap-2 rounded-md border border-line bg-void/60 px-3 py-2 text-left"
              >
                <ClipboardCopy className="mt-0.5 size-3.5 shrink-0 text-teal" />
                <span>
                  <span className="block text-xs text-muted">{copied === id ? "Copied" : label}</span>
                  <span className="block font-mono text-[11px] leading-relaxed text-titanium">
                    {cmd}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
