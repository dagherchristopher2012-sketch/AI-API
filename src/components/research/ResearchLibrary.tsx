"use client";
import { useMemo, useState } from "react";
import { ExternalLink, TriangleAlert } from "lucide-react";
import type { Figure, Source } from "@/data/schema";
import { BoundaryChip, MethodChip } from "@/components/Evidence";
import { formatDate } from "@/lib/format";
import { ScrollRegion } from "@/components/ScrollRegion";

const EVIDENCE_LABEL: Record<Source["evidenceType"], string> = {
  "peer-reviewed": "Peer-reviewed",
  preprint: "Preprint (not yet peer-reviewed)",
  "company-report": "Company report",
  "government-report": "Government report",
  "intergovernmental-report": "Intergovernmental report",
  "ngo-report": "NGO / research organisation",
  "programme-guidance": "Programme guidance",
};

function figureValue(f: Figure) {
  const n = (x: number) => x.toLocaleString("en-GB", { maximumFractionDigits: 6 });
  if (f.value !== undefined) return `${f.qualifier ? f.qualifier + " " : ""}${n(f.value)} ${f.unit}`;
  return `${n(f.low!)}–${n(f.high!)} ${f.unit}`;
}

export function ResearchLibrary({ sources, figures }: { sources: Source[]; figures: Figure[] }) {
  const [q, setQ] = useState("");
  const [who, setWho] = useState("");

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return sources.filter((s) => {
      if (who && s.independence !== who) return false;
      if (!needle) return true;
      const hay = [s.id, s.title, s.authors.join(" "), s.organisation ?? "", s.summary, ...s.keyFindings].join(" ").toLowerCase();
      return hay.includes(needle);
    });
  }, [sources, q, who]);

  const select = "field";
  return (
    <div className="mt-6">
      <div className="grid gap-x-8 gap-y-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:max-w-[1000px]" role="search">
        <label className="grid gap-1 text-[14px] text-ink-muted">
          Search
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search titles, authors and findings" className={select} />
        </label>
        <label className="grid gap-1 text-[14px] text-ink-muted">
          Reported by
          <select value={who} onChange={(e) => setWho(e.target.value)} className={select}>
            <option value="">Anyone</option>
            <option value="company-reported">The company itself</option>
            <option value="independent">Independent researchers</option>
          </select>
        </label>
      </div>
      <p className="mt-4 text-[16px] text-ink-secondary" role="status" aria-live="polite">
        Showing {shown.length} of {sources.length} sources
      </p>

      <ol className="mt-4 grid">
        {shown.map((s) => {
          const figs = figures.filter((f) => f.sourceId === s.id);
          return (
            <li key={s.id} id={s.id} className="scroll-mt-24 border-t border-border py-8">
              <article aria-labelledby={`${s.id}-t`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="chip whitespace-normal">{EVIDENCE_LABEL[s.evidenceType]}</span>
                  <span className="chip">{s.independence === "company-reported" ? "Company-reported" : "Independent"}</span>
                </div>
                <h3 id={`${s.id}-t`} className="heading-3 mt-3">
                  {s.title}
                </h3>
                <p className="mt-1 text-[16px] text-ink-secondary">
                  {s.authors.length > 3 ? `${s.authors.slice(0, 3).join(", ")} and others` : s.authors.join(", ")}
                  {s.organisation ? ` · ${s.organisation}` : ""} · {formatDate(s.published)}
                  {s.version ? ` · ${s.version}` : ""}
                </p>
                {s.review && <p className="mt-1 text-[16px] text-ink-secondary">Review: {s.review}</p>}
                {s.verification === "secondary" && (
                  <p className="mt-3 flex items-start gap-2 text-[16px] text-ink-secondary">
                    <TriangleAlert size={18} strokeWidth={2} aria-hidden className="mt-0.5 shrink-0 text-[var(--verdict-misleading)]" />
                    We could not read the original document; this entry relies on a secondary summary and is not used in calculations.
                  </p>
                )}
                <p className="mt-3 measure">{s.summary}</p>

                <details className="mt-4 group">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-primary">Findings, figures and limitations</summary>
                  <div className="mt-2 grid gap-5">
                    <div>
                      <h4 className="label-mono text-ink-muted">Key findings</h4>
                      <ul className="mt-2 list-disc pl-5 text-[16px]">
                        {s.keyFindings.map((k) => <li key={k}>{k}</li>)}
                      </ul>
                    </div>
                    {figs.length > 0 && (
                      <ScrollRegion label={`Figures we use from ${s.title}`} className="overflow-x-auto">
                        <h4 className="label-mono text-ink-muted">Figures we use</h4>
                        <table className="mt-2 w-full min-w-[640px] border-collapse text-left text-[16px]">
                          <thead>
                            <tr className="border-b border-border">
                              <th className="py-2 pr-3 label-mono text-ink-muted font-medium">Value</th>
                              <th className="py-2 pr-3 label-mono text-ink-muted font-medium">Per</th>
                              <th className="py-2 pr-3 label-mono text-ink-muted font-medium">Boundary · method</th>
                              <th className="py-2 label-mono text-ink-muted font-medium">In the source</th>
                            </tr>
                          </thead>
                          <tbody>
                            {figs.map((f) => (
                              <tr key={f.id} id={f.id} className="border-b border-border align-top">
                                <td className="py-3 pr-3 font-mono tabular whitespace-nowrap">{figureValue(f)}</td>
                                <td className="py-3 pr-3">{f.per}</td>
                                <td className="py-3 pr-3"><div className="flex flex-wrap gap-1.5"><BoundaryChip boundary={f.boundary} /><MethodChip method={f.method} /></div></td>
                                <td className="py-3 text-ink-secondary"><q>{f.quote}</q> <span className="text-ink-muted">({f.location})</span></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </ScrollRegion>
                    )}
                    <div>
                      <h4 className="label-mono text-ink-muted">Limitations</h4>
                      <ul className="mt-2 list-disc pl-5 text-[16px]">
                        {s.limitations.map((k) => <li key={k}>{k}</li>)}
                      </ul>
                    </div>
                  </div>
                </details>

                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-muted">
                  <a href={s.url} rel="noopener noreferrer" target="_blank" className="inline-flex items-center gap-1 text-[16px]">
                    Read the original <ExternalLink size={16} strokeWidth={1.75} aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                  <span>Last verified {formatDate(s.lastVerified)}</span>
                  {s.licence && <span>Licence: {s.licence}</span>}
                </p>
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
