import { jsPDF } from "jspdf";
import { formatBytes } from "./format";
import { WARNING_COPY, type WarningLevel } from "./types";
import { deleteCommand, reviewCommands, soakNotes, type PlanItem } from "./scripts";

export async function downloadPlanPdf(opts: {
  sourceLabel: string;
  session: string;
  quarantine: string;
  items: PlanItem[];
  brick: boolean;
}): Promise<void> {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  let y = 56;
  doc.setFillColor(7, 8, 10);
  doc.rect(0, 0, w, doc.internal.pageSize.getHeight(), "F");
  doc.setTextColor(196, 165, 116);
  doc.setFont("times", "italic");
  doc.setFontSize(11);
  doc.text("CANOPY  ·  PLAN", 48, y);
  y += 28;
  doc.setTextColor(232, 228, 217);
  doc.setFont("times", "normal");
  doc.setFontSize(28);
  doc.text("What you decided", 48, y);
  y += 22;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(138, 134, 128);
  doc.text(`${opts.sourceLabel}   ·   session ${opts.session}`, 48, y);
  y += 28;

  const q = opts.items.filter((i) => i.assignment.bucket === "throwout");
  const m = opts.items.filter((i) => i.assignment.bucket === "relocate");
  doc.setTextColor(0, 240, 208);
  doc.setFontSize(11);
  doc.text(`${q.length} to throw out    ${m.length} to relocate`, 48, y);
  y += 20;

  doc.setTextColor(232, 228, 217);
  doc.setFontSize(9);
  const lines = opts.items.slice(0, 18).map((it) => {
    const tag = it.assignment.bucket === "relocate" ? "MOVE" : "STAGE";
    return `${tag}  ${formatBytes(it.node.size).padStart(8)}  ${it.originalPath}`;
  });
  for (const line of lines) {
    if (y > 640) break;
    doc.text(line.slice(0, 92), 48, y);
    y += 13;
  }
  if (opts.items.length > 18) {
    doc.setTextColor(138, 134, 128);
    doc.text(`+ ${opts.items.length - 18} more in the JSON inventory`, 48, y);
    y += 18;
  }

  y += 8;
  doc.setTextColor(196, 165, 116);
  doc.setFontSize(10);
  doc.text("Soak", 48, y);
  y += 14;
  doc.setTextColor(138, 134, 128);
  doc.setFontSize(9);
  for (const n of soakNotes()) {
    doc.text(`•  ${n}`, 48, y);
    y += 12;
  }
  y += 10;
  doc.setTextColor(196, 165, 116);
  doc.text("Review", 48, y);
  y += 14;
  doc.setFont("courier", "normal");
  doc.setTextColor(197, 193, 183);
  for (const c of reviewCommands(opts.quarantine)) {
    doc.text(c, 48, y);
    y += 12;
  }
  y += 8;
  doc.setTextColor(224, 122, 122);
  doc.text("Delete — your hands, one folder, after you looked", 48, y);
  y += 14;
  doc.setTextColor(232, 228, 217);
  doc.text(deleteCommand(opts.quarantine), 48, y);

  const worst: WarningLevel = opts.items.reduce<WarningLevel>((acc, it) => {
    const order = { none: 0, data: 1, secret: 2, system: 3 };
    return order[it.node.warning] > order[acc] ? it.node.warning : acc;
  }, "none");
  if (worst !== "none") {
    y += 22;
    doc.setTextColor(224, 122, 122);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(WARNING_COPY[worst], 48, y, { maxWidth: w - 96 });
  }

  if (opts.brick) {
    doc.addPage();
    doc.setFillColor(7, 8, 10);
    doc.rect(0, 0, w, doc.internal.pageSize.getHeight(), "F");
    doc.setTextColor(224, 122, 122);
    doc.setFont("times", "italic");
    doc.setFontSize(14);
    doc.text("LAST WARNING", 48, 80);
    doc.setFont("times", "normal");
    doc.setFontSize(42);
    doc.setTextColor(232, 228, 217);
    doc.text("Good luck.", 48, 150);
    doc.setFontSize(11);
    doc.setTextColor(138, 134, 128);
    doc.text(
      "This plan stages system paths. You were warned in the volume, the bucket, checkout, and here. Restore first if the soak fails.",
      48,
      190,
      { maxWidth: w - 96 },
    );
    doc.setFont("courier", "normal");
    doc.setFontSize(10);
    doc.setTextColor(94, 224, 208);
    doc.text(`Restore script is canopy-restore-${opts.session}.sh`, 48, 250);
  }

  doc.save(`canopy-plan-${opts.session}.pdf`);
}
