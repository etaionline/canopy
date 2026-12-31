import { useCanopy } from "@/lib/canopy/store";
import type { BucketId } from "@/lib/canopy/types";
import { cn } from "@/lib/utils";

const ORDER: BucketId[] = ["maybe", "keep", "relocate", "throwout"];

function tone(id: BucketId): string {
  if (id === "throwout") return "border-danger/50 text-danger";
  if (id === "relocate") return "border-teal/50 text-teal";
  if (id === "keep") return "border-ok/50 text-ok";
  return "border-titanium/40 text-titanium";
}

export function BasketDock() {
  const assignments = useCanopy((s) => s.assignments);
  const armed = useCanopy((s) => s.armedBasket);
  const armBasket = useCanopy((s) => s.armBasket);
  const relocateLabel = useCanopy((s) => s.relocateLabel);
  const keepLabel = useCanopy((s) => s.keepLabel);
  const setBasketLabel = useCanopy((s) => s.setBasketLabel);

  const counts = { maybe: 0, keep: 0, relocate: 0, throwout: 0 };
  for (const a of Object.values(assignments)) counts[a.bucket] += 1;

  const label = (id: BucketId) => {
    if (id === "relocate") return relocateLabel;
    if (id === "keep") return keepLabel;
    if (id === "throwout") return "Throw out";
    return "Maybe";
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-2 pb-2 sm:px-4">
      <div className="pointer-events-auto flex w-full max-w-3xl gap-2 overflow-x-auto rounded-xl border border-line bg-elevated/95 p-2">
        {ORDER.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => armBasket(armed === id ? null : id)}
            className={cn(
              "flex min-w-[5.5rem] flex-1 flex-col items-start rounded-md border px-2 py-1.5 text-left sm:min-w-[7.5rem] sm:px-3 sm:py-2",
              tone(id),
              armed === id && "basket-armed bg-pink/10",
            )}
          >
            <span className="hidden text-[10px] uppercase tracking-wider text-subtle sm:block">
              {id === "maybe" || id === "throwout" ? "fixed" : "renameable"}
            </span>
            {id === "relocate" || id === "keep" ? (
              <input
                value={label(id)}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setBasketLabel(id, e.target.value)}
                className="w-full bg-transparent text-sm font-medium outline-none"
              />
            ) : (
              <span className="text-sm font-medium">{label(id)}</span>
            )}
            <span className="font-mono text-[11px] tabular-nums">{counts[id]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function ArmedHint() {
  const armedBasket = useCanopy((s) => s.armedBasket);
  const armedTag = useCanopy((s) => s.armedTag);
  const tags = useCanopy((s) => s.tags);
  if (!armedBasket && !armedTag) return null;
  const tag = tags.find((t) => t.id === armedTag);
  return (
    <div className="pointer-events-none absolute left-1/2 top-16 z-20 -translate-x-1/2 rounded-full border border-pink/40 bg-elevated px-3 py-1 text-xs text-pink">
      {armedBasket
        ? `Basket armed — tap files to send them to ${armedBasket}`
        : `Tag armed — tap files to mark ${tag?.name ?? armedTag}`}
    </div>
  );
}
