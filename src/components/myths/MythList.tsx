"use client";
import { SourceLink } from "@/components/SourceLink";
import type { VerdictT } from "@/data/schema";
import { VerdictBadge } from "@/components/VerdictBadge";
import { BoundaryChip, MethodChip } from "@/components/Evidence";
import type { BoundaryT, Figure } from "@/data/schema";
import { formatDate } from "@/lib/format";
import { GlowCard } from "@/components/ui/spotlight-card";

/** A myth with its evidence already resolved on the server, so the client needs no dataset. */
export interface MythView {
  id: string;
  claim: string;
  verdict: VerdictT;
  short: string;
  explanation: string[];
  limitations: string[];
  lastVerified: string;
  evidence: {
    note: string;
    sourceId: string;
    sourceTitle: string;
    sourceKind: string; // "company-reported" etc.
    figure?: { label: string; valueText: string; per: string /* year */; boundary: BoundaryT; method: Figure["method"] };
  }[];
}

export function MythList({ myths }: { myths: MythView[] }) {
  return (
    <div>
      <ol className="mt-8 grid gap-4 lg:grid-cols-2">
        {myths.map((m) => (
          <GlowCard as="li" key={m.id} id={m.id.toLowerCase()} className="scroll-mt-24 p-6 md:p-8">
            <h3 className="max-w-[38ch] text-[22px] font-semibold leading-tight tracking-[-0.01em]">“{m.claim}”</h3>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <VerdictBadge verdict={m.verdict} />
              <span className="text-[14px] text-ink-muted">Last checked {formatDate(m.lastVerified)}</span>
            </div>
            <p className="measure mt-3 text-[18px] leading-relaxed text-ink-secondary">{m.short}</p>

            <details className="group mt-4">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-text">
                <span className="group-open:hidden">Show the evidence</span>
                <span className="hidden group-open:inline">Hide the evidence</span>
              </summary>
              <div className="mt-4 grid gap-8 lg:grid-cols-[1.1fr_1fr]">
                <div className="measure">
                  <h4 className="heading-4">Why</h4>
                  {m.explanation.map((p) => (
                    <p key={p} className="mt-3 text-ink-secondary">{p}</p>
                  ))}
                  <h4 className="heading-4 mt-6">Limitations</h4>
                  <ul className="mt-2 list-disc pl-5 text-ink-secondary">
                    {m.limitations.map((l) => <li key={l} className="mt-1">{l}</li>)}
                  </ul>
                </div>
                <div>
                  <h4 className="heading-4">Evidence</h4>
                  <ul className="mt-3 grid">
                    {m.evidence.map((e, i) => (
                      <li key={i} className="border-t border-border py-4">
                        {e.figure ? (
                          <>
                            <p className="num text-[22px] font-medium text-ink">{e.figure.valueText}</p>
                            <p className="mt-1 text-[16px] text-ink-secondary">{e.figure.label}, {e.figure.per}</p>
                          </>
                        ) : (
                          <p className="font-bold">{e.sourceTitle}</p>
                        )}
                        <p className="mt-2 text-[16px]">{e.note}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {e.figure && <BoundaryChip boundary={e.figure.boundary} />}
                          {e.figure && <MethodChip method={e.figure.method} />}
                          <span className="chip">{e.sourceKind}</span>
                          <SourceLink className="chip" id={e.sourceId} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </details>
          </GlowCard>
        ))}
      </ol>
    </div>
  );
}
