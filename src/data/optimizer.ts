/**
 * Optimizer configuration. Like the calculator, it types no numbers: the model-switch saving is
 * computed from Jegham et al.'s per-model energy figures, read from data/figures.json by ID.
 */
import { getFigure } from "@/data";
import type { SwitchSaving } from "@/lib/optimize";

const wh = (id: string) => {
  const v = getFigure(id).value;
  if (v === undefined) throw new Error(`${id} has no value`);
  return v;
};

/**
 * Moving a short prompt from a full-size reasoning model to a standard model from the same
 * provider, in the one study that measured them with the same method. Low end: the standard
 * model that used the most energy; high end: the one that used the least.
 */
export const SWITCH_FIGURES = {
  reasoning: "JEGHAM-2025-O3",
  standardHigh: "JEGHAM-2025-GPT-4-1",
  standardLow: "JEGHAM-2025-GPT-4-1-NANO",
  // Shown in the caveat: a smaller reasoning model can use less than a standard one.
  smallReasoning: "JEGHAM-2025-O3-MINI",
} as const;

export function getSwitchSaving(): SwitchSaving & { figureIds: string[]; reasoningWh: number; standardWh: [number, number]; smallReasoningWh: number } {
  const r = wh(SWITCH_FIGURES.reasoning);
  const hi = wh(SWITCH_FIGURES.standardHigh);
  const lo = wh(SWITCH_FIGURES.standardLow);
  return {
    low: 1 - hi / r,
    high: 1 - lo / r,
    figureIds: [SWITCH_FIGURES.reasoning, SWITCH_FIGURES.standardHigh, SWITCH_FIGURES.standardLow],
    reasoningWh: r,
    standardWh: [lo, hi],
    smallReasoningWh: wh(SWITCH_FIGURES.smallReasoning),
  };
}
