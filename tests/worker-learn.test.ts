import { describe, expect, it } from "vitest";
import { addTo, CONCEPTS, empty, MIN_TO_SHOW, publish, Submission } from "../worker/src/learn";

const one = (before: boolean, after: boolean, firstForm: "A" | "B" = "A") => ({
  firstForm,
  results: CONCEPTS.map((concept) => ({ concept, before, after })),
});

describe("anonymous learning totals", () => {
  it("accepts exactly one result per idea and nothing else", () => {
    expect(Submission.safeParse(one(false, true)).success).toBe(true);
    expect(Submission.safeParse({ ...one(false, true), name: "x" }).success).toBe(false);
    expect(Submission.safeParse({ firstForm: "A", results: one(true, true).results.slice(1) }).success).toBe(false);
    const dup = one(true, true);
    dup.results[1] = { ...dup.results[0]! };
    expect(Submission.safeParse(dup).success).toBe(false);
  });
  it("publishes nothing below the minimum group size", () => {
    let t = empty();
    for (let i = 0; i < MIN_TO_SHOW - 1; i++) t = addTo(t, one(false, true));
    expect(publish(t)).toEqual({ ready: false, n: MIN_TO_SHOW - 1, minimum: MIN_TO_SHOW });
  });
  it("publishes shares and means once enough people have shared", () => {
    let t = empty();
    for (let i = 0; i < MIN_TO_SHOW; i++) t = addTo(t, one(i % 2 === 0, true, i % 2 ? "A" : "B"));
    const p = publish(t);
    expect(p.ready).toBe(true);
    if (!p.ready) return;
    expect(p.concepts.every((c) => c.beforePct === 50 && c.afterPct === 100)).toBe(true);
    expect(p.meanAfter).toBe(CONCEPTS.length);
    expect(p.byFirstForm.map((f) => f.n)).toEqual([MIN_TO_SHOW / 2, MIN_TO_SHOW / 2]);
  });
});
