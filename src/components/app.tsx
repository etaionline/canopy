import { Ingest } from "@/components/ingest";
import { Shell } from "@/components/shell";
import { useCanopy } from "@/lib/canopy/store";

export function App() {
  const root = useCanopy((s) => s.root);
  if (!root) return <Ingest />;
  return <Shell />;
}
