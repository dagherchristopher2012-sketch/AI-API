import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/PageIntro";
import { VerdictBadge } from "@/components/VerdictBadge";
import { MythList, type MythView } from "@/components/myths/MythList";
import { ClaimChecker } from "@/components/factcheck/ClaimChecker";
import { getFigure, getSource, myths } from "@/data";
import type { VerdictT } from "@/data/schema";
import { figureValueText } from "@/lib/format";

export const metadata: Metadata = {
  title: "Fact-Check",
  description: "Common claims about AI and water, checked against published evidence, with sources, limitations and the date we last checked.",
};

const VERDICT_MEANING: [VerdictT, string][] = [
  ["supported", "The evidence backs the claim as stated."],
  ["partially-supported", "Part of the claim holds; part needs context or is wrong."],
  ["misleading", "It contains something true but leaves a wrong impression."],
  ["unsupported", "The evidence contradicts the claim or does not back it."],
  ["insufficient-evidence", "There is not enough published evidence to judge."],
];

function toView(): MythView[] {
  return myths.map((m) => ({
    id: m.id,
    claim: m.claim,
    verdict: m.verdict,
    short: m.short,
    explanation: m.explanation,
    limitations: m.limitations,
    lastVerified: m.lastVerified,
    evidence: m.evidence.map((e) => {
      const f = e.figureId ? getFigure(e.figureId) : undefined;
      const s = getSource(f ? f.sourceId : e.sourceId!);
      return {
        note: e.note,
        sourceId: s.id,
        sourceTitle: s.title,
        sourceKind: s.independence === "company-reported" ? "Company-reported" : "Independent",
        figure: f && { label: f.label, valueText: figureValueText(f), per: String(f.year), boundary: f.boundary, method: f.method },
      };
    }),
  }));
}

export default function Page() {
  return (
    <>
      <PageIntro
        eyebrow="Fact-Check"
        title="Myth vs reality"
        lead="Common claims about AI and water, checked against published evidence. The aim is not to defend AI or attack it, but to show what the evidence does and does not say."
      />
      <section className="container-page py-12" aria-labelledby="verdicts-h">
        <h2 id="verdicts-h" className="sr-only">What the verdicts mean</h2>
        <details className="max-w-[820px] rounded-xl border border-border bg-surface-alt p-5">
          <summary className="min-h-11 cursor-pointer font-bold">What the five verdicts mean</summary>
          <dl className="mt-4 grid gap-3">
            {VERDICT_MEANING.map(([v, text]) => (
              <div key={v} className="grid items-center gap-2 sm:grid-cols-[230px_1fr]">
                <dt><VerdictBadge verdict={v} /></dt>
                <dd className="m-0 text-ink-secondary">{text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-[16px] text-ink-secondary">
            Verdicts rest only on the sources in our <Link href="/research/">research library</Link>. When we do arithmetic on published figures, the text says so.
          </p>
        </details>
      </section>
      <section className="container-page pb-16" aria-labelledby="claims-h">
        <h2 id="claims-h" className="heading-2 mb-6">Claims we have checked</h2>
        <MythList myths={toView()} />
      </section>
      <section id="check" className="scroll-mt-20 border-t border-border bg-surface-alt" aria-labelledby="check-h">
        <div className="container-page py-12">
          <h2 id="check-h" className="heading-2">Check your own claim</h2>
          <p className="measure mt-3 text-ink-secondary">
            We first show the closest claims we have already checked. If the AI checker is on, it then assesses your claim using only our research
            library, cites its sources, and says “insufficient evidence” rather than guessing.
          </p>
          <div className="mt-6">
            <ClaimChecker myths={myths.map((m) => ({ id: m.id, claim: m.claim, verdict: m.verdict, short: m.short }))} />
          </div>
        </div>
      </section>
    </>
  );
}
