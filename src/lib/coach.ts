/**
 * Rule-based sustainability coach. Deterministic: the same answers always give the same advice,
 * no AI model is called, and every suggestion says whether its effect is quantified.
 *
 * Ranking: estimated benefit (midpoint of the quantified reduction) × practicality × how little
 * it disrupts the person's work. Unquantified suggestions follow the quantified ones.
 */
import { leverReductions, type Habits, type SwitchSaving } from "./optimize";

export type Task = "writing" | "questions" | "coding" | "documents" | "images";
export const TASKS: { id: Task; label: string }[] = [
  { id: "writing", label: "Writing and editing" },
  { id: "questions", label: "Questions and learning" },
  { id: "coding", label: "Coding" },
  { id: "documents", label: "Long documents or data" },
  { id: "images", label: "Making images" },
];

export type LongReplies = "often" | "sometimes" | "rarely";

export interface CoachInput extends Habits {
  promptsPerDay: number;
  tasks: Task[];
  longReplies: LongReplies;
  /** Some of the person's work genuinely needs the most capable model. */
  needsTopModel: boolean;
  /** Uses AI for long, demanding jobs such as coding agents (the calculator's "mixed" profile). */
  heavyJobs: boolean;
}

export type Effect =
  | { kind: "quantified"; low: number; high: number } // fractional reduction of the person's estimate
  | { kind: "not-quantified"; why: string };

export interface Suggestion {
  id: string;
  title: string;
  action: string;
  why: string;
  effect: Effect;
  practicality: "easy" | "moderate";
  disruption: "none" | "low" | "some";
  evidence: { figureIds?: string[]; sourceIds?: string[] };
}

const P = { easy: 1, moderate: 0.75 } as const;
const D = { none: 1, low: 0.85, some: 0.6 } as const;

export function score(s: Suggestion): number {
  const benefit = s.effect.kind === "quantified" ? (s.effect.low + s.effect.high) / 2 : 0;
  return benefit * P[s.practicality] * D[s.disruption];
}

export function coach(input: CoachInput, sw: SwitchSaving): Suggestion[] {
  const lev = leverReductions(input, sw);
  const out: Suggestion[] = [];

  if (input.regenShare > 0)
    out.push({
      id: "regen",
      title: "Refine the prompt instead of regenerating",
      action: "When an answer misses, say what was wrong (“shorter”, “use British spelling”, “focus on X”) rather than asking for a fresh attempt.",
      why: "Each regeneration is a full new answer. A targeted follow-up usually gets you there in fewer tries.",
      effect: { kind: "quantified", ...lev.regen },
      practicality: "easy",
      disruption: "none",
      evidence: {},
    });

  if (input.repeatShare > 0)
    out.push({
      id: "reuse",
      title: "Keep the answers you reuse",
      action: "Save useful answers, templates and explanations in a note or document so you don’t ask for them again.",
      why: "Re-asking for something you already had costs a whole new prompt and often gives a slightly different answer.",
      effect: { kind: "quantified", ...lev.repeat },
      practicality: "easy",
      disruption: "none",
      evidence: {},
    });

  if (input.reasoningShare > 0)
    out.push({
      id: "right-size",
      title: input.needsTopModel ? "Save reasoning models for the hard problems" : "Start with a standard model",
      action: input.needsTopModel
        ? "Keep the most capable model for work that needs it, and use a standard model for quick questions, rewording and simple lookups."
        : "Use a standard model first and switch to a reasoning model only if the answer isn’t good enough.",
      why: "In one study that measured many models the same way, a full-size reasoning model used several times more energy for a short prompt than standard models from the same provider.",
      effect: { kind: "quantified", ...lev.reasoning },
      practicality: "easy",
      disruption: input.needsTopModel ? "low" : "some",
      evidence: { sourceIds: ["JEGHAM-2025"] },
    });

  if (input.heavyJobs || input.tasks.includes("coding") || input.tasks.includes("documents"))
    out.push({
      id: "scope-big-jobs",
      title: "Scope long jobs tightly",
      action: "For coding agents and long-document work, give a clear goal, point to the relevant files or sections, and stop runs that wander.",
      why: "OpenAI reports that its average query uses far more energy than its median, because a small share of long, demanding jobs uses much more. Those jobs are where most of a heavy user’s footprint is likely to be.",
      effect: { kind: "not-quantified", why: "We can’t tell from your answers how long your jobs are, and no source measures how much tighter scoping saves." },
      practicality: "moderate",
      disruption: "low",
      evidence: { figureIds: ["OPENAI-2026-ENERGY-MEDIAN", "OPENAI-2026-ENERGY-MEAN"] },
    });

  if (input.tasks.includes("images"))
    out.push({
      id: "images",
      title: "Make fewer image variations",
      action: "Describe the image carefully before generating, and refine one result rather than generating many batches.",
      why: "In a controlled study of open models, generating an image used about 60 times more energy than generating text, on average.",
      effect: { kind: "not-quantified", why: "The calculator covers text prompts only, so we can’t estimate your image use. The study measured energy, not water." },
      practicality: "easy",
      disruption: "low",
      evidence: { figureIds: ["LUCCIONI-2024-TEXT-GEN", "LUCCIONI-2024-IMAGE-GEN"] },
    });

  if (input.longReplies !== "rarely")
    out.push({
      id: "concise",
      title: "Ask for shorter answers when you don’t need detail",
      action: "Add “in three sentences” or “just the code” when that is all you need.",
      why: "Writing more text takes more computation, and long replies are slower to read too.",
      effect: { kind: "not-quantified", why: "We have not found a published measurement of how much water shorter replies save, so we don’t put a number on it." },
      practicality: "easy",
      disruption: "none",
      evidence: {},
    });

  return out
    .map((s, i) => ({ s, i }))
    .sort((a, b) => score(b.s) - score(a.s) || a.i - b.i)
    .map(({ s }) => s);
}
