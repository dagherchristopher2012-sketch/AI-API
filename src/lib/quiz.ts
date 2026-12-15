/**
 * Quiz engine: paired forms with counterbalanced order. Half of people take form A first and
 * half form B, so a change in score is not just one form being easier. Pure functions only.
 */
export type Form = "A" | "B";
export const DONT_KNOW = -1;

export interface Item {
  id: string;
  concept: string;
  form: Form;
  options: string[];
  answer: number;
}

/** Counterbalancing: a fair coin decides which form comes first. */
export function assignFirstForm(rand: () => number = Math.random): Form {
  return rand() < 0.5 ? "A" : "B";
}

export const otherForm = (f: Form): Form => (f === "A" ? "B" : "A");

/** Stable option order per question (seeded by its id), so the answer isn't always in one place. */
export function optionOrder(id: string, n: number): number[] {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [idx[i], idx[j]] = [idx[j]!, idx[i]!];
  }
  return idx;
}

export function scoreOf(items: Item[], answers: Record<string, number>): number {
  return items.filter((q) => answers[q.id] === q.answer).length;
}

export type Change = "learned" | "kept" | "slipped" | "still-learning";

/** Per-concept result: correct before and after → kept; wrong then right → learned; etc. */
export function conceptChanges(pre: Item[], post: Item[], preAns: Record<string, number>, postAns: Record<string, number>) {
  return pre.map((p) => {
    const q = post.find((x) => x.concept === p.concept)!;
    const before = preAns[p.id] === p.answer;
    const after = postAns[q.id] === q.answer;
    const change: Change = before ? (after ? "kept" : "slipped") : after ? "learned" : "still-learning";
    return { concept: p.concept, before, after, change };
  });
}
