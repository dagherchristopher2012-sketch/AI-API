import { describe, expect, it } from "vitest";
import { loadExplore, locations, solutions, stressFor, waterStress } from "@/data/explore";
import solutionsJson from "@data/solutions.json";
import waterStressJson from "@data/water-stress.json";
import locationsJson from "@data/locations.json";

describe("explore and solutions data", () => {
  it("matches the published values used in the page copy", () => {
    const by = (id: string) => locations.locations.find((l) => l.id === id)!;
    // Li et al. Table 1: Washington has the highest total, Ireland the lowest.
    const totals = locations.locations.map((l) => l.perRequestMl.total);
    expect(by("USA-WA").perRequestMl.total).toBe(Math.max(...totals));
    expect(by("IRL").perRequestMl.total).toBe(Math.min(...totals));
    expect(by("USA-WA").perRequestMl.offSite).toBeGreaterThan(by("USA-WA").perRequestMl.onSite);
  });
  it("looks up stress for states and countries", () => {
    expect(stressFor("USA-TX")).toBe(3);
    expect(stressFor("USA-WA")).toBe(1);
    expect(stressFor("IND")).toBe(4);
    expect(stressFor("IRL")).toBe(0);
    expect(stressFor(undefined)).toBeNull();
    expect(stressFor("ZZZ")).toBeNull();
  });
  it("labels every solution with a known status and at least one action", () => {
    for (const s of solutions) {
      expect(["proven", "emerging", "theoretical"]).toContain(s.status);
      expect(s.actions.length).toBeGreaterThan(0);
    }
    // Proven claims must carry evidence.
    expect(solutions.filter((s) => s.status === "proven" && s.evidence.length === 0)).toEqual([]);
  });
  it("uses five Aqueduct categories", () => {
    expect(waterStress.categories).toHaveLength(5);
  });
  it("rejects a location whose parts do not add up", () => {
    const bad = structuredClone(locationsJson) as { locations: { perRequestMl: { total: number } }[] };
    bad.locations[0]!.perRequestMl.total += 1;
    expect(() => loadExplore({ solutionsJson, waterStressJson, locationsJson: bad })).toThrow(/≠ total/);
  });
  it("rejects a solution citing a missing source", () => {
    const bad = structuredClone(solutionsJson) as { evidence: { sourceId?: string }[] }[];
    const s = bad.find((x) => x.evidence.some((e) => e.sourceId))!;
    s.evidence.find((e) => e.sourceId)!.sourceId = "NOPE-2099";
    expect(() => loadExplore({ solutionsJson: bad, waterStressJson, locationsJson })).toThrow(/missing source/);
  });
});
