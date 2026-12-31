import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatBytes } from "@/lib/canopy/format";
import { downloadPlanPdf } from "@/lib/canopy/pdf";
import {
  defaultQuarantine,
  deleteCommand,
  planItems,
  restoreScript,
  reviewCommands,
  soakNotes,
  stageScript,
} from "@/lib/canopy/scripts";
import { activeRoot, useCanopy } from "@/lib/canopy/store";
import { WARNING_COPY } from "@/lib/canopy/types";
import { ClipboardCopy, Download, Undo2 } from "lucide-react";
import { useMemo, useState } from "react";

function downloadText(name: string, body: string) {
  const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function Checkout() {
  const store = useCanopy();
  const root = activeRoot(store);
  const [copied, setCopied] = useState<string | null>(null);
  const items = useMemo(
    () => (root ? planItems(root, store.assignments) : []),
    [root, store.assignments],
  );
  const maybe = Object.values(store.assignments).filter((a) => a.bucket === "maybe");
  const keep = Object.values(store.assignments).filter((a) => a.bucket === "keep");
  const brick = items.some((i) => i.node.warning === "system");
  const qPath = store.quarantine || defaultQuarantine(store.session);

  const copy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    window.setTimeout(() => setCopied(null), 1200);
  };

  if (!root) return null;

  return (
    <div className="h-full overflow-auto px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-4xl pb-24">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-teal">Checkout</p>
        <h2 className="mt-2 font-display text-3xl">Confirm the buckets</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Stage is a move. Soak the machine. Review the quarantine. Restore if it broke.
          Delete is one folder when you are ready — not a generated scatter-rm.
        </p>
        <p className="mt-2 text-sm text-muted">
          {maybe.length} in Maybe (held back) · {keep.length} Keep (never staged)
        </p>

        {brick ? (
          <div className="mt-4 rounded-md border border-danger/40 bg-danger/10 p-4 text-sm text-danger">
            This plan includes system paths. Restore is in the download. Last warning sits on
            the last page of the PDF. Good luck.
          </div>
        ) : null}

        <label className="mt-6 block text-xs text-muted">
          Quarantine folder
          <input
            value={qPath}
            onChange={(e) => store.setQuarantine(e.target.value)}
            className="mt-1 h-11 w-full rounded-md border border-line bg-elevated px-3 font-mono text-sm text-fg focus-visible:outline-2 focus-visible:outline-teal"
          />
        </label>

        <div className="mt-6 overflow-hidden rounded-lg border border-line">
          {items.length === 0 ? (
            <p className="p-6 text-sm text-muted">
              Buckets are empty. Arm Throw out or Relocate, then tap files in the graph.
            </p>
          ) : (
            <ul>
              {items.map((it) => (
                <li key={it.node.id} className="border-t border-line first:border-t-0">
                  <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={it.assignment.bucket === "throwout" ? "danger" : "teal"}>
                          {it.assignment.bucket}
                        </Badge>
                        {it.node.warning !== "none" ? (
                          <Badge tone={it.node.warning === "system" ? "danger" : it.node.warning === "secret" ? "warn" : "gold"}>
                            {it.node.warning}
                          </Badge>
                        ) : null}
                        <span className="font-mono text-[11px] text-muted tabular-nums">
                          {formatBytes(it.node.size)}
                        </span>
                      </div>
                      <p className="mt-1 truncate font-mono text-xs text-titanium">{it.originalPath}</p>
                      {it.node.warning !== "none" ? (
                        <p className="mt-1 text-xs text-muted">{WARNING_COPY[it.node.warning]}</p>
                      ) : null}
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:w-64">
                      <input
                        aria-label="Rename"
                        placeholder="rename on move"
                        value={it.assignment.newName ?? ""}
                        onChange={(e) => store.rename(it.node.id, e.target.value)}
                        className="h-10 rounded-sm border border-line bg-void px-2 font-mono text-xs focus-visible:outline-teal"
                      />
                      {it.assignment.bucket === "relocate" ? (
                        <input
                          aria-label="Destination"
                          placeholder="/new/parent"
                          value={it.assignment.dest ?? ""}
                          onChange={(e) => store.setDest(it.node.id, e.target.value)}
                          className="h-10 rounded-sm border border-line bg-void px-2 font-mono text-xs focus-visible:outline-teal"
                        />
                      ) : null}
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={() => store.isolate(it.node.id)}>
                          Isolate
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => store.assign(it.node.id, null)}>
                          Pull back
                        </Button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <section className="mt-8">
          <h3 className="text-sm font-medium">Soak</h3>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {soakNotes().map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>

        <section className="mt-6">
          <h3 className="text-sm font-medium">Review commands</h3>
          <div className="mt-2 space-y-2">
            {reviewCommands(qPath).map((c) => (
              <div key={c} className="flex items-center gap-2 rounded-sm border border-line bg-elevated px-3 py-2">
                <code className="flex-1 overflow-x-auto font-mono text-[11px]">{c}</code>
                <Button variant="ghost" size="sm" onClick={() => void copy(c, c)}>
                  <ClipboardCopy className="size-3.5" />
                  {copied === c ? "Copied" : "Copy"}
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6">
          <h3 className="text-sm font-medium">Atomic delete — you run this</h3>
          <div className="mt-2 flex items-center gap-2 rounded-sm border border-danger/30 bg-danger/8 px-3 py-2">
            <code className="flex-1 font-mono text-[11px] text-danger">{deleteCommand(qPath)}</code>
            <Button variant="ghost" size="sm" onClick={() => void copy("rm", deleteCommand(qPath))}>
              {copied === "rm" ? "Copied" : "Copy"}
            </Button>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap gap-2">
          <Button
            variant="teal"
            disabled={items.length === 0}
            onClick={() =>
              downloadText(
                `canopy-stage-${store.session}.sh`,
                stageScript({ items, session: store.session, quarantine: qPath }),
              )
            }
          >
            <Download className="size-4" />
            Stage script
          </Button>
          <Button
            variant="outline"
            disabled={items.length === 0}
            onClick={() =>
              downloadText(
                `canopy-restore-${store.session}.sh`,
                restoreScript({ items, session: store.session, quarantine: qPath }),
              )
            }
          >
            <Undo2 className="size-4" />
            Reverse flow
          </Button>
          <Button
            variant="outline"
            disabled={items.length === 0}
            onClick={() =>
              downloadText(
                `canopy-inventory-${store.session}.json`,
                JSON.stringify(
                  {
                    session: store.session,
                    source: store.sourceLabel,
                    quarantine: qPath,
                    items: items.map((i) => ({
                      path: i.originalPath,
                      size: i.node.size,
                      bucket: i.assignment.bucket,
                      dest: i.assignment.dest,
                      rename: i.assignment.newName,
                      warning: i.node.warning,
                    })),
                  },
                  null,
                  2,
                ),
              )
            }
          >
            JSON
          </Button>
          <Button
            variant="gold"
            disabled={items.length === 0}
            onClick={() =>
              void downloadPlanPdf({
                sourceLabel: store.sourceLabel,
                session: store.session,
                quarantine: qPath,
                items,
                brick,
              })
            }
          >
            PDF briefing
          </Button>
        </div>
      </div>
    </div>
  );
}
