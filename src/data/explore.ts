/**
 * Explore and Solutions content, validated like the research dataset. Cross-references to
 * sources, figures and water-stress regions are checked; an error stops the build.
 */
import { z } from "zod";
import solutionsJson from "@data/solutions.json";
import waterStressJson from "@data/water-stress.json";
import locationsJson from "@data/locations.json";
import { figures, sources } from "@/data";
import { LocationsSchema, SolutionSchema, WaterStressSchema, type Locations, type Solution, type WaterStress } from "./schema";

export function loadExplore(raw: { solutionsJson: unknown; waterStressJson: unknown; locationsJson: unknown } = { solutionsJson, waterStressJson, locationsJson }) {
  const solutions = z.array(SolutionSchema).parse(raw.solutionsJson);
  const waterStress = WaterStressSchema.parse(raw.waterStressJson);
  const locations = LocationsSchema.parse(raw.locationsJson);
  const sourceIds = new Set(sources.map((s) => s.id));
  const figureIds = new Set(figures.map((f) => f.id));
  const errors: string[] = [];
  if (new Set(solutions.map((s) => s.id)).size !== solutions.length) errors.push("duplicate solution id");
  for (const s of solutions)
    for (const e of s.evidence) {
      if ("sourceId" in e && !sourceIds.has(e.sourceId)) errors.push(`solution ${s.id} cites missing source ${e.sourceId}`);
      if ("figureId" in e && !figureIds.has(e.figureId)) errors.push(`solution ${s.id} cites missing figure ${e.figureId}`);
    }
  for (const id of [waterStress.sourceId, locations.sourceId]) if (!sourceIds.has(id)) errors.push(`missing source ${id}`);
  const stressIds = new Set([...waterStress.countries.map((c) => c.iso3), ...waterStress.regions.map((r) => r.id)]);
  for (const l of locations.locations) {
    if (l.stressRef && !stressIds.has(l.stressRef)) errors.push(`location ${l.id} has unknown stress region ${l.stressRef}`);
    const { onSite, offSite, total } = l.perRequestMl;
    if (Math.abs(onSite + offSite - total) > 0.002) errors.push(`location ${l.id}: on-site + off-site ≠ total`);
  }
  if (errors.length) throw new Error("Explore/Solutions content errors:\n" + errors.join("\n"));
  return { solutions, waterStress, locations };
}

const ex = loadExplore();
export const solutions: Solution[] = ex.solutions;
export const waterStress: WaterStress = ex.waterStress;
export const locations: Locations = ex.locations;

/** Stress category (0–4) for a location's stressRef, or null when there is no data. */
export function stressFor(ref: string | undefined): number | null {
  if (!ref) return null;
  const r = waterStress.regions.find((x) => x.id === ref);
  if (r) return r.cat;
  return waterStress.countries.find((c) => c.iso3 === ref)?.cat ?? null;
}
