import { describe, expect, it } from "vitest";
import { annualOutcome, avoidedShare, reduction, MAX_AVOIDED } from "@/lib/optimize";
import { coach, score } from "@/lib/coach";
import { getSwitchSaving } from "@/data/optimizer";
import { point } from "@/lib/calc";

const sw = { low: 0.25, high: 0.8 };
const none = { regenShare: 0, repeatShare: 0, reasoningShare: 0 };

describe("optimizer", () => {
  it("is zero with no changes", () => {
    expect(reduction(none, sw)).toEqual({ low: 0, high: 0 });
  });
  it("scales linearly with avoided prompts", () => {
    expect(reduction({ ...none, regenShare: 0.1, repeatShare: 0.15 }, sw).low).toBeCloseTo(0.25);
  });
  it("caps avoided prompts", () => {
    expect(avoidedShare({ ...none, regenShare: 0.8, repeatShare: 0.8 })).toBe(MAX_AVOIDED);
  });
  it("combines avoided prompts and model switching multiplicatively", () => {
    const r = reduction({ regenShare: 0.2, repeatShare: 0, reasoningShare: 0.5 }, sw);
    expect(r.low).toBeCloseTo(1 - 0.8 * (1 - 0.5 * 0.25));
    expect(r.high).toBeCloseTo(1 - 0.8 * (1 - 0.5 * 0.8));
  });
  it("computes annual savings end-to-end", () => {
    const o = annualOutcome(point(1), 10, { ...none, regenShare: 0.5 }, sw);
    expect(o.current.central).toBe(3650);
    expect(o.saved).toEqual({ low: 1825, high: 1825 });
  });
  it("reads the switch saving from the dataset as a range", () => {
    const s = getSwitchSaving();
    expect(s.low).toBeGreaterThan(0.2);
    expect(s.low).toBeLessThan(s.high);
    expect(s.high).toBeLessThan(0.9);
  });
});

describe("coach", () => {
  const base = { ...none, promptsPerDay: 20, tasks: [] as never[], longReplies: "rarely" as const, needsTopModel: false, heavyJobs: false };
  it("gives nothing to change for someone with no wasteful habits", () => {
    expect(coach(base, sw)).toEqual([]);
  });
  it("ranks bigger quantified savings first and unquantified last", () => {
    const out = coach({ ...base, regenShare: 0.05, repeatShare: 0.2, tasks: ["images"], longReplies: "often" }, sw);
    expect(out.map((s) => s.id)).toEqual(["reuse", "regen", "images", "concise"]);
    expect(score(out[3]!)).toBe(0);
  });
  it("is deterministic", () => {
    const i = { ...base, regenShare: 0.1, reasoningShare: 0.4, tasks: ["coding" as const] };
    expect(coach(i, sw)).toEqual(coach(i, sw));
  });
});
