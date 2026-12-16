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
  const { label, Icon, fg } = VERDICTS[verdict];
  return (
    <span className="inline-flex items-center gap-2 text-[16px] font-semibold leading-tight text-ink">
      <Icon size={18} strokeWidth={2} aria-hidden style={{ color: fg }} />
      {label}
    </span>
  );
}
