import type { PerPromptEstimate } from "./calc";

export type CalcBoundary = "on-site" | "on-site-plus-electricity" | "lifecycle";
export const CALC_BOUNDARIES: CalcBoundary[] = ["on-site", "on-site-plus-electricity", "lifecycle"];

/**
 * How someone uses AI. Providers publish medians (a typical prompt) and sometimes averages
 * (which include long, demanding jobs), so these two profiles map onto published statistics
 * instead of an invented length multiplier.
 */
export type ProfileId = "everyday" | "mixed";

export interface ProfileOption {
  id: ProfileId;
  label: string;
  help: string;
}

export interface ProviderOption {
  id: string;
  name: string;
  /** Who makes it, shown under the name in the picker. */
  maker: string;
  /** True when the maker has published its own per-prompt water figure; false when we show the range studies give. */
  published: boolean;
  /** What the provider's figures describe, e.g. "Gemini Apps text prompts, May 2025". */
  reference: string;
  estimates: Record<ProfileId, Record<CalcBoundary, PerPromptEstimate>>;
}

/** Direct, household-scale water uses — the only things we set beside per-prompt AI water. */
export interface Comparator {
  id: string;
  label: string; // "glass of water (250 mL)"
  plural: string; // "glasses of water (250 mL)"
  ml: number;
  figureId?: string; // absent for definitional units such as a 250 mL glass
}

export interface FigureRef {
  id: string;
  sourceId: string;
  label: string;
}

export interface CalculatorData {
  providers: ProviderOption[];
  profiles: ProfileOption[];
  comparators: Comparator[];
  figureRefs: Record<string, FigureRef>;
}

const PROFILE_IDS: ProfileId[] = ["everyday", "mixed"];

/** Uses ("everyday", "mixed") this provider has at least one figure for. */
export function availableProfiles(p: ProviderOption): ProfileId[] {
  return PROFILE_IDS.filter((pr) => CALC_BOUNDARIES.some((b) => p.estimates[pr][b].basis !== "unavailable"));
}

/** Kinds of water this provider has a figure for, for that use. */
export function availableBoundaries(p: ProviderOption, profile: ProfileId): CalcBoundary[] {
  return CALC_BOUNDARIES.filter((b) => p.estimates[profile][b].basis !== "unavailable");
}

/** The nearest choice that has data, so a visitor never lands on an empty result. */
export function resolveChoice(p: ProviderOption, profile: ProfileId, boundary: CalcBoundary): { profile: ProfileId; boundary: CalcBoundary } {
  const profiles = availableProfiles(p);
  const pr = profiles.includes(profile) ? profile : profiles[0]!;
  const bs = availableBoundaries(p, pr);
  return { profile: pr, boundary: bs.includes(boundary) ? boundary : bs[0]! };
}
