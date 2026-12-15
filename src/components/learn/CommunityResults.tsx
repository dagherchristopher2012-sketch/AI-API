"use client";

/** Site-wide, anonymous before/after shares per idea. Shown only when the Worker is configured. */
import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";
import { ScrollRegion } from "@/components/ScrollRegion";

type Stats =
  | { ready: false; n: number; minimum: number }
  | {
      ready: true;
      n: number;
      minimum: number;
      questionsPerQuiz: number;
      meanBefore: number;
      meanAfter: number;
      concepts: { concept: string; beforePct: number | null; afterPct: number | null }[];
    };

export function CommunityResults({ titles }: { titles: Record<string, string> }) {
  const [stats, setStats] = useState<Stats | null | "error">(null);
  useEffect(() => {
    if (!API_URL) return;
    fetch(`${API_URL}/api/learn`, { signal: AbortSignal.timeout(10_000) })
      .then((r) => (r.ok ? (r.json() as Promise<Stats>) : Promise.reject()))
      .then(setStats, () => setStats("error"));
  }, []);
  if (!API_URL || stats === null) return null;

  return (
    <section className="border-t border-border bg-surface-alt" aria-labelledby="community-h">
      <div className="container-page py-12">
        <h2 id="community-h" className="heading-2">What everyone learned</h2>
        {stats === "error" ? (
          <p className="mt-3 text-ink-secondary">The shared results couldn't be loaded right now.</p>
        ) : !stats.ready ? (
          <p className="measure mt-3 text-ink-secondary">
            Not enough people have shared their results yet ({stats.n} of the {stats.minimum} needed). We don't show totals from small groups, because
            they would be unreliable and could reveal individual answers.
          </p>
        ) : (
          <>
            <p className="measure mt-3 text-ink-secondary">
              From {stats.n.toLocaleString("en-GB")} people who chose to share: an average of {stats.meanBefore} of {stats.questionsPerQuiz} right
              before the lessons and {stats.meanAfter} after. People who share may not be typical visitors, so treat this as a rough guide, not a study
              result.
            </p>
            <ScrollRegion label="Share of people right on each idea" className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-left text-[16px]">
                <caption className="sr-only">Share of people who answered each idea correctly, before and after the lessons</caption>
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="py-2 pr-3">Idea</th>
                    <th scope="col" className="py-2 pr-3 text-right">Right before</th>
                    <th scope="col" className="py-2 text-right">Right after</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.concepts.map((c) => (
                    <tr key={c.concept} className="border-b border-border">
                      <th scope="row" className="py-2 pr-3 font-bold">{titles[c.concept] ?? c.concept}</th>
                      <td className="py-2 pr-3 text-right tabular">{c.beforePct ?? "–"}%</td>
                      <td className="py-2 text-right tabular">{c.afterPct ?? "–"}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollRegion>
          </>
        )}
      </div>
    </section>
  );
}
