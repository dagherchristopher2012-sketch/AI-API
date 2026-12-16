import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addImpact, CHANGE_IDS, emptyImpact, ImpactEvent, MIN_FOR_BREAKDOWN, publishImpact } from "../worker/src/impact";

describe("anonymous impact counts", () => {
  it("accepts only the known event shapes, with nothing extra", () => {
    expect(ImpactEvent.safeParse({ event: "estimate" }).success).toBe(true);
    expect(ImpactEvent.safeParse({ event: "change", change: "regen" }).success).toBe(true);
    expect(ImpactEvent.safeParse({ event: "change", change: "made-up" }).success).toBe(false);
    expect(ImpactEvent.safeParse({ event: "estimate", litres: 500 }).success).toBe(false);
    expect(ImpactEvent.safeParse({ event: "claim" }).success).toBe(false); // claims are counted by the Worker only
  });
  it("lists exactly the changes Reduce can suggest", () => {
    const coach = readFileSync("src/lib/coach.ts", "utf8");
    const ids = [...coach.matchAll(/^\s+id: "([a-z-]+)",$/gm)].map((m) => m[1]).sort();
    expect([...CHANGE_IDS].sort()).toEqual(ids);
  });
  it("counts all time and this month, and keeps only two months", () => {
    let t = emptyImpact(new Date("2026-10-05"));
    t = addImpact(t, { event: "estimate" }, new Date("2026-10-05"));
    t = addImpact(t, { event: "estimate" }, new Date("2026-11-05"));
    t = addImpact(t, { event: "claim" }, new Date("2026-12-05"));
    expect(t.all).toEqual({ estimate: 2, change: 0, claim: 1 });
    expect(Object.keys(t.months).sort()).toEqual(["2026-11", "2026-12"]);
    const p = publishImpact(t, new Date("2026-12-20"));
    expect(p.thisMonth).toEqual({ month: "2026-12", estimate: 0, change: 0, claim: 1 });
  });
  it("shows which changes are chosen only from the minimum number of choices", () => {
    let t = emptyImpact();
    for (let i = 0; i < MIN_FOR_BREAKDOWN - 1; i++) t = addImpact(t, { event: "change", change: i % 3 ? "regen" : "concise" });
    expect(publishImpact(t).topChanges).toBeNull();
    t = addImpact(t, { event: "change", change: "regen" });
    expect(publishImpact(t).topChanges?.[0]).toEqual({ id: "regen", n: 7 });
  });
});

describe("impact titles on the home page", () => {
  it("has a title for every change", async () => {
    const src = readFileSync("src/components/home/ImpactCounts.tsx", "utf8");
    for (const id of CHANGE_IDS) expect(src).toMatch(new RegExp(`(^|\\s)"?${id}"?: "`, "m"));
  });
});
