"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Calculator, CheckCircle2, Droplets } from "lucide-react";
import { GlowCard } from "@/components/ui/spotlight-card";
import { loadImpact, type PublishedImpact } from "@/lib/impact";
import { formatDate } from "@/lib/format";

/** Titles of the changes Reduce suggests, for the "most chosen" list. Kept in step with src/lib/coach.ts by a test. */
export const CHANGE_TITLES: Record<string, string> = {
  regen: "Refine the prompt instead of regenerating",
  reuse: "Keep the answers you reuse",
  "right-size": "Start with a standard model",
  "scope-big-jobs": "Scope long jobs tightly",
  images: "Make fewer image variations",
  concise: "Ask for shorter answers",
};

const n = (x: number) => x.toLocaleString("en-GB");
const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleString("en-GB", { month: "long", timeZone: "UTC" });

/**
 * Site-wide impact: real, anonymous counts from the AI service (worker/src/impact.ts). Hidden when the service
 * isn't set up or can't be reached, so the page never shows a made-up or placeholder number.
 */
export function ImpactCounts() {
  const [data, setData] = useState<PublishedImpact | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    loadImpact(ac.signal).then(setData);
    return () => ac.abort();
  }, []);
  if (!data) return null;

  const stats = [
    { icon: Calculator, value: data.all.estimate, month: data.thisMonth.estimate, label: (k: number) => `${k === 1 ? "person" : "people"} worked out their AI water use`, href: "/calculate/" },
    { icon: Droplets, value: data.all.change, month: data.thisMonth.change, label: (k: number) => `${k === 1 ? "person" : "people"} chose a change to use less`, href: "/optimize/" },
    { icon: CheckCircle2, value: data.all.claim, month: data.thisMonth.claim, label: (k: number) => `${k === 1 ? "claim" : "claims"} checked against the sources`, href: "/fact-check/" },
  ];
  const max = Math.max(1, ...(data.topChanges ?? []).map((c) => c.n));

  return (
    <section aria-labelledby="impact-h" className="container-page py-20 md:py-28">
      <div className="mx-auto max-w-[760px] text-center">
        <p className="eyebrow">Impact so far</p>
        <h2 id="impact-h" className="two-tone mt-3 text-[clamp(32px,4.4vw,52px)] leading-[1.05]">
          People using this site,
          <span>counted, never tracked.</span>
        </h2>
      </div>

      <div className="mt-12 grid gap-4 md:grid-cols-3">
        {stats.map(({ icon: Icon, value, month, label, href }) => (
          <GlowCard key={href} className="p-6 md:p-8">
            <Icon aria-hidden size={22} className="text-accent" />
            <p className="num mt-6 text-[clamp(40px,4.4vw,56px)] font-bold leading-none tracking-tight text-ink">{n(value)}</p>
            <p className="mt-3 text-[17px] text-ink-secondary">
              <Link href={href} className="text-ink no-underline hover:underline">
                {label(value)}
              </Link>
            </p>
            <p className="mt-4 text-[15px] text-ink-muted">
              {n(month)} in {monthName(data.thisMonth.month)}
            </p>
          </GlowCard>
        ))}
      </div>

      {data.topChanges ? (
        <GlowCard className="mt-4 p-6 md:p-8">
          <h3 className="text-[18px] font-semibold">The changes people choose most</h3>
          <ol className="mt-5 grid gap-4">
            {data.topChanges.map((c) => (
              <li key={c.id} className="grid gap-2">
                <div className="flex items-baseline justify-between gap-4 text-[16px]">
                  <span className="text-ink">{CHANGE_TITLES[c.id] ?? c.id}</span>
                  <span className="num whitespace-nowrap text-ink-secondary">{n(c.n)} people</span>
                </div>
                <span aria-hidden className="block h-2 overflow-hidden rounded-full bg-surface-tint">
                  <span className="block h-full rounded-full bg-accent" style={{ width: `${(100 * c.n) / max}%` }} />
                </span>
              </li>
            ))}
          </ol>
        </GlowCard>
      ) : (
        <p className="mt-6 text-center text-[15px] text-ink-muted">
          Which changes people choose most appears once {data.minForBreakdown} people have chosen one.
        </p>
      )}

      <p className="mx-auto mt-6 max-w-[64ch] text-center text-[15px] text-ink-muted">
        Counting since {formatDate(data.since)}. Each count is just “one more”: we never record who you are, your answers or your
        AI, and a browser that asks not to be tracked isn’t counted. Each browser counts once a day per kind.
      </p>
    </section>
  );
}
