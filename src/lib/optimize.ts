/**
 * Optimizer engine. Pure functions, no UI, unit-tested.
 *
 * Only two kinds of change are quantified, because only these have a defensible basis:
 *  1. Prompts you no longer send (regenerations, repeated questions). Pure arithmetic: fewer
 *     prompts, proportionally less water.
 *  2. Sending simple tasks to a standard model instead of a reasoning model. The saving per
 *     moved prompt is a RANGE taken from one study's modelled energy figures, assuming water
 *     rises in proportion to energy.
 * Shorter replies are not quantified: we have no published measurement to base a number on.
 */
import type { Range } from "./calc";
import { DAYS_PER_YEAR } from "./calc";

export interface Habits {
  /** Share of daily prompts that are regenerations you could avoid (0–1). */
  regenShare: number;
  /** Share of daily prompts that re-ask something you already had an answer to (0–1). */
  repeatShare: number;
  /** Share of the remaining prompts sent to a reasoning model that a standard model could handle (0–1). */
  reasoningShare: number;
}

/** The fraction saved when one prompt moves from a reasoning model to a standard model. */
export interface SwitchSaving {
  low: number;
  high: number;
}

export const MAX_AVOIDED = 0.9;

const clamp01 = (x: number) => Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));

/** Share of prompts no longer sent. Capped: the tool is about efficiency, not stopping AI use. */
export function avoidedShare(h: Habits): number {
  return Math.min(MAX_AVOIDED, clamp01(h.regenShare) + clamp01(h.repeatShare));
}

/** Fractional reduction in water for a given per-prompt switching saving s. */
export function reductionAt(h: Habits, s: number): number {
  const a = avoidedShare(h);
  const m = clamp01(h.reasoningShare);
  return 1 - (1 - a) * (1 - m * clamp01(s));
}

/** Reduction as a low–high range of fractions (equal ends when no model switch is involved). */
export function reduction(h: Habits, sw: SwitchSaving): { low: number; high: number } {
  return { low: reductionAt(h, sw.low), high: reductionAt(h, sw.high) };
}

/**
 * Annual water now and after the changes. Uncertainty in the per-prompt figure and in the
 * switching saving are combined end-to-end, so the savings range is wide on purpose.
 */
export function annualOutcome(perPromptMl: Range, promptsPerDay: number, h: Habits, sw: SwitchSaving) {
  const n = Math.max(0, promptsPerDay) * DAYS_PER_YEAR;
  const red = reduction(h, sw);
  const current: Range = { low: perPromptMl.low * n, central: perPromptMl.central * n, high: perPromptMl.high * n };
  const savedLow = current.low * red.low;
  const savedHigh = current.high * red.high;
  return { current, reduction: red, saved: { low: savedLow, high: savedHigh } };
}

/** The saving for each habit on its own, used to rank the coach's suggestions. */
export function leverReductions(h: Habits, sw: SwitchSaving) {
  return {
    regen: { low: clamp01(h.regenShare), high: clamp01(h.regenShare) },
    repeat: { low: clamp01(h.repeatShare), high: clamp01(h.repeatShare) },
    reasoning: { low: clamp01(h.reasoningShare) * sw.low, high: clamp01(h.reasoningShare) * sw.high },
  };
}
