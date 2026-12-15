/**
 * Anonymous, aggregated learning measurement. No AI, no identifiers: each submission adds to
 * running totals (how many people answered each idea correctly before and after the lessons),
 * and the individual submission is discarded. Totals are published only from MIN_TO_SHOW people.
 */
import { z } from "zod";
import { quiz } from "@/data/learn";

export const MIN_TO_SHOW = 30;
export const CONCEPTS = [...new Set(quiz.map((q) => q.concept))].sort();

export const Submission = z
  .object({
    firstForm: z.enum(["A", "B"]),
    results: z.array(z.object({ concept: z.string(), before: z.boolean(), after: z.boolean() }).strict()),
  })
  .strict()
  .refine((s) => s.results.length === CONCEPTS.length && CONCEPTS.every((c) => s.results.filter((r) => r.concept === c).length === 1), {
    message: "one result per concept",
  });
export type SubmissionT = z.infer<typeof Submission>;

export interface Totals {
  n: number;
  byFirstForm: Record<"A" | "B", { n: number; before: number; after: number }>;
  concepts: Record<string, { before: number; after: number }>;
}
export const empty = (): Totals => ({
  n: 0,
  byFirstForm: { A: { n: 0, before: 0, after: 0 }, B: { n: 0, before: 0, after: 0 } },
  concepts: Object.fromEntries(CONCEPTS.map((c) => [c, { before: 0, after: 0 }])),
});

export function addTo(t: Totals, s: SubmissionT): Totals {
  const before = s.results.filter((r) => r.before).length;
  const after = s.results.filter((r) => r.after).length;
  t.n += 1;
  const f = t.byFirstForm[s.firstForm];
  f.n += 1;
  f.before += before;
  f.after += after;
  for (const r of s.results) {
    const c = (t.concepts[r.concept] ??= { before: 0, after: 0 });
    if (r.before) c.before += 1;
    if (r.after) c.after += 1;
  }
  return t;
}

/** What the site may publish: shares, never single responses, and only from MIN_TO_SHOW people. */
export function publish(t: Totals) {
  if (t.n < MIN_TO_SHOW) return { ready: false as const, n: t.n, minimum: MIN_TO_SHOW };
  const share = (k: number, n: number) => (n ? Math.round((100 * k) / n) : null);
  return {
    ready: true as const,
    n: t.n,
    minimum: MIN_TO_SHOW,
    questionsPerQuiz: CONCEPTS.length,
    meanBefore: Math.round((10 * (t.byFirstForm.A.before + t.byFirstForm.B.before)) / t.n) / 10,
    meanAfter: Math.round((10 * (t.byFirstForm.A.after + t.byFirstForm.B.after)) / t.n) / 10,
    byFirstForm: (["A", "B"] as const).map((k) => ({ firstForm: k, n: t.byFirstForm[k].n })),
    concepts: CONCEPTS.map((c) => ({ concept: c, beforePct: share(t.concepts[c]!.before, t.n), afterPct: share(t.concepts[c]!.after, t.n) })),
  };
}
