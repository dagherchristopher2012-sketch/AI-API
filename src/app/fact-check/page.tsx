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
        title="Check a claim"
        quiet="about AI and water."
        lead="Type something you’ve heard or read. We show what the published evidence says, or browse the claims we’ve already checked below."
      />
      <section id="check" className="container-page scroll-mt-24 pb-10" aria-label="Check a claim">
        <ClaimChecker myths={myths.map((m) => ({ id: m.id, claim: m.claim, verdict: m.verdict, short: m.short }))} />
      </section>
      <section aria-labelledby="claims-h">
        <div className="container-page pb-24 pt-10">
          <h2 id="claims-h" className="two-tone text-[clamp(28px,3.2vw,40px)]">
            Claims we’ve already checked.
            <span>{myths.length} so far.</span>
          </h2>
          <MythList myths={toView()} />
          <details className="fold glow mt-10 max-w-[820px]">
            <summary>What the verdicts mean</summary>
            <dl className="mt-2 grid gap-3 pb-4">
              {VERDICT_MEANING.map(([v, text]) => (
                <div key={v} className="grid items-center gap-2 sm:grid-cols-[230px_1fr]">
                  <dt><VerdictBadge verdict={v} /></dt>
                  <dd className="m-0 text-ink-secondary">{text}</dd>
                </div>
              ))}
            </dl>
            <p className="pb-4 text-[16px] text-ink-secondary">
              Verdicts rest only on the sources in our <Link href="/research/">research library</Link>. When we do arithmetic on published figures, the text says so.
            </p>
          </details>
        </div>
      </section>
    </>
  );
}
