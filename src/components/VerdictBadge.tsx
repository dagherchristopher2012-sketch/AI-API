import { CircleCheck, CircleDotDashed, TriangleAlert, CircleX, CircleQuestionMark } from "lucide-react";
import type { VerdictT } from "@/data/schema";

const VERDICTS: Record<VerdictT, { label: string; Icon: typeof CircleCheck; fg: string; bg: string }> = {
  supported: { label: "Supported", Icon: CircleCheck, fg: "var(--verdict-supported)", bg: "var(--verdict-supported-bg)" },
  "partially-supported": { label: "Partially supported", Icon: CircleDotDashed, fg: "var(--verdict-partial)", bg: "var(--verdict-partial-bg)" },
  misleading: { label: "Misleading", Icon: TriangleAlert, fg: "var(--verdict-misleading)", bg: "var(--verdict-misleading-bg)" },
  unsupported: { label: "Unsupported", Icon: CircleX, fg: "var(--verdict-unsupported)", bg: "var(--verdict-unsupported-bg)" },
  "insufficient-evidence": { label: "Insufficient evidence", Icon: CircleQuestionMark, fg: "var(--verdict-insufficient)", bg: "var(--verdict-insufficient-bg)" },
};

export function verdictLabel(v: VerdictT) {
  return VERDICTS[v].label;
}

/** Icon + word + colour, always together. */
export function VerdictBadge({ verdict }: { verdict: VerdictT }) {
  const { label, Icon, fg, bg } = VERDICTS[verdict];
  return (
    <span className="inline-flex items-center gap-2 rounded-sm py-2 pl-2.5 pr-3.5 text-[16px] font-bold leading-tight" style={{ color: fg, background: bg }}>
      <Icon size={20} strokeWidth={1.75} aria-hidden />
      {label}
    </span>
  );
}
