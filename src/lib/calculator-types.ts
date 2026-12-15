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
