"use client";
import { useState } from "react";
import Link from "next/link";
import type { VerdictT } from "@/data/schema";
import { VerdictBadge, verdictLabel } from "@/components/VerdictBadge";
import { BoundaryChip, MethodChip } from "@/components/Evidence";
import type { BoundaryT, Figure } from "@/data/schema";
import { formatDate } from "@/lib/format";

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

const ORDER: VerdictT[] = ["supported", "partially-supported", "misleading", "unsupported", "insufficient-evidence"];

export function MythList({ myths }: { myths: MythView[] }) {
  const [filter, setFilter] = useState<VerdictT | "all">("all");
  const counts = Object.fromEntries(ORDER.map((v) => [v, myths.filter((m) => m.verdict === v).length])) as Record<VerdictT, number>;
  const shown = filter === "all" ? myths : myths.filter((m) => m.verdict === filter);

  return (
    <div>
      <div role="group" aria-label="Filter by verdict" className="flex flex-wrap gap-2">
        {(["all", ...ORDER] as const).map((v) => {
          const n = v === "all" ? myths.length : counts[v];
          if (n === 0) return null;
          return (
            <button
              key={v}
              type="button"
              aria-pressed={filter === v}
              onClick={() => setFilter(v)}
              className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-[16px] aria-pressed:border-primary aria-pressed:bg-surface-tint aria-pressed:font-bold"
            >
              {v === "all" ? "All claims" : verdictLabel(v)}
              <span className="font-mono text-[14px] text-ink-muted">{n}</span>
            </button>
          );
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {shown.length} of {myths.length} claims.
      </p>

      <ol className="mt-8 grid gap-6">
        {shown.map((m) => (
          <li key={m.id} id={m.id.toLowerCase()} className="scroll-mt-24 rounded-xl border border-border bg-surface-raised p-5 md:p-7">
            <p className="label-mono text-ink-muted">The claim</p>
            <h3 className="heading-3 mt-2 max-w-[38ch]">“{m.claim}”</h3>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <VerdictBadge verdict={m.verdict} />
              <span className="text-[14px] text-ink-muted">Last checked {formatDate(m.lastVerified)}</span>
            </div>
            <p className="measure mt-4 text-[19px] leading-relaxed">{m.short}</p>

            <details className="group mt-4">
              <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-primary">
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
                  <ul className="mt-3 grid gap-3">
                    {m.evidence.map((e, i) => (
                      <li key={i} className="rounded-lg border border-border bg-surface p-4">
                        {e.figure ? (
                          <>
                            <p className="font-mono text-[20px] tabular text-ink">{e.figure.valueText}</p>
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
                          <Link className="chip" href={`/research/#${e.sourceId}`}>[{e.sourceId}]</Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
