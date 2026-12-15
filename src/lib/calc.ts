/**
 * Calculator engine. Pure functions only: no UI, no AI model, fully unit-tested.
 *
 * Every per-prompt estimate is a Range (low / central / high, in mL) plus the figure IDs
 * it was built from, so the UI can always show where a number came from.
 */

export interface Range {
  low: number;
  central: number;
  high: number;
}

export type Basis =
  | "reported" // the provider published this number for this boundary
  | "derived" // we combined published figures (e.g. reported energy × grid water intensity)
  | "studies" // no provider figure: independent studies' range for comparable systems
  | "unavailable"; // no defensible estimate at this boundary

export interface PerPromptEstimate {
  basis: Basis;
  ml?: Range;
  figureIds: string[];
  /** Plain-language explanation of how the number was produced. */
  note: string;
}

export const DAYS_PER_YEAR = 365;
export const DAYS_PER_MONTH = 365 / 12;

export function point(x: number): Range {
  return { low: x, central: x, high: x };
}

export function range(low: number, central: number, high: number): Range {
  if (!(low <= central && central <= high)) throw new Error(`invalid range ${low} ≤ ${central} ≤ ${high}`);
  return { low, central, high };
}

/** Multiply two independent non-negative ranges end-to-end (low×low, high×high). */
export function mul(a: Range, b: Range): Range {
  return { low: a.low * b.low, central: a.central * b.central, high: a.high * b.high };
}

export function add(a: Range, b: Range): Range {
  return { low: a.low + b.low, central: a.central + b.central, high: a.high + b.high };
}

export function times(a: Range, k: number): Range {
  return { low: a.low * k, central: a.central * k, high: a.high * k };
}

/**
 * Water at the "+ electricity" boundary from a reported energy figure:
 *   on-site water + energy (kWh) × water consumed per kWh of electricity generated.
 * energyWh is per prompt; ewif is L/kWh (= mL/Wh, so the units line up directly).
 */
export function withElectricity(onSiteMl: Range, energyWh: Range, ewifLPerKwh: Range): Range {
  return add(onSiteMl, mul(energyWh, ewifLPerKwh));
}

export interface UsageInput {
  promptsPerDay: number;
  /** Multiplier for response length relative to the reference prompt behind the figure. */
  lengthFactor: Range;
}

export interface PeriodTotals {
  perPrompt: Range;
  daily: Range;
  monthly: Range;
  annual: Range;
}

export function totals(perPromptMl: Range, usage: UsageInput): PeriodTotals {
  if (!(usage.promptsPerDay >= 0) || !Number.isFinite(usage.promptsPerDay)) throw new Error("promptsPerDay must be a non-negative number");
  const perPrompt = mul(perPromptMl, usage.lengthFactor);
  const daily = times(perPrompt, usage.promptsPerDay);
  return {
    perPrompt,
    daily,
    monthly: times(daily, DAYS_PER_MONTH),
    annual: times(daily, DAYS_PER_YEAR),
  };
}

/** How many of a reference amount (e.g. a 250 mL glass) a volume equals. */
export function equivalents(volumeMl: number, referenceMl: number): number {
  if (referenceMl <= 0) throw new Error("reference must be positive");
  return volumeMl / referenceMl;
}

/** Ratio between the ends of a range, to flag very wide uncertainty in the UI. */
export function spread(r: Range): number {
  return r.low > 0 ? r.high / r.low : Infinity;
}
