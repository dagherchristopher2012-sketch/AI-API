/**
 * Site-wide impact counts. Anonymous and aggregated: each event adds 1 to a running total and to this month's total,
 * and nothing else is kept: no identifiers, no timestamps per event, no answers, no litres. The browser sends each kind
 * of event at most once a day (see src/lib/impact.ts), and the Worker also limits each visitor per day.
 *
 * Events:
 *   estimate  someone worked out their own yearly water (home estimate or calculator)
 *   change    someone chose a change on Reduce ("I'll try this"), with which change
 *   claim     a claim was checked with the AI checker (counted by the Worker itself, not sent by the page)
 */
import { z } from "zod";

/** Every change Reduce can suggest. A test keeps this in step with src/lib/coach.ts. */
export const CHANGE_IDS = ["regen", "reuse", "right-size", "scope-big-jobs", "images", "concise"] as const;
export type ChangeId = (typeof CHANGE_IDS)[number];

/** The breakdown of which changes people chose is shown only from this many choices, so no single choice stands out. */
export const MIN_FOR_BREAKDOWN = 10;

export const ImpactEvent = z.discriminatedUnion("event", [
  z.object({ event: z.literal("estimate") }).strict(),
  z.object({ event: z.literal("change"), change: z.enum(CHANGE_IDS) }).strict(),
]);
export type ImpactEventT = z.infer<typeof ImpactEvent> | { event: "claim" };

interface Bucket {
  estimate: number;
  change: number;
  claim: number;
}
export interface ImpactTotals {
  all: Bucket;
  /** "2026-12" → that month's counts. Only the current and previous month are kept. */
  months: Record<string, Bucket>;
  changes: Record<string, number>;
  since: string;
}

const zero = (): Bucket => ({ estimate: 0, change: 0, claim: 0 });
export const emptyImpact = (now = new Date()): ImpactTotals => ({ all: zero(), months: {}, changes: {}, since: now.toISOString().slice(0, 10) });
export const monthOf = (d: Date) => d.toISOString().slice(0, 7);

export function addImpact(t: ImpactTotals, e: ImpactEventT, now = new Date()): ImpactTotals {
  const m = monthOf(now);
  const month = (t.months[m] ??= zero());
  t.all[e.event] += 1;
  month[e.event] += 1;
  if (e.event === "change") t.changes[e.change] = (t.changes[e.change] ?? 0) + 1;
  // Keep this month and last month only.
  const keep = new Set([m, monthOf(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)))]);
  for (const k of Object.keys(t.months)) if (!keep.has(k)) delete t.months[k];
  return t;
}

/** What the site may show: plain counts, plus which changes are most chosen once there are enough choices. */
export function publishImpact(t: ImpactTotals, now = new Date()) {
  const month = t.months[monthOf(now)] ?? zero();
  const topChanges =
    t.all.change >= MIN_FOR_BREAKDOWN
      ? Object.entries(t.changes)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([id, n]) => ({ id, n }))
      : null;
  return { since: t.since, all: t.all, thisMonth: { month: monthOf(now), ...month }, topChanges, minForBreakdown: MIN_FOR_BREAKDOWN };
}
export type PublishedImpact = ReturnType<typeof publishImpact>;
