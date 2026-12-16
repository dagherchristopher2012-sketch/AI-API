/**
 * Calculator configuration: how published figures become per-prompt estimates.
 * Numbers are never typed here — every value is read from data/figures.json by ID,
 * so correcting a figure in the dataset corrects the calculator.
 */
import { getFigure, figures } from "@/data";
import { point, range, withElectricity, type PerPromptEstimate, type Range } from "@/lib/calc";
import type { CalculatorData, CalcBoundary, Comparator, ProfileId, ProviderOption } from "@/lib/calculator-types";

/** WRI's recommended conversion (WRI-2020-ELECTRICITY, Results). */
export const LITRES_PER_US_GALLON = 3.785;

const val = (id: string): number => {
  const f = getFigure(id);
  if (f.value === undefined) throw new Error(`${id} has no single value`);
  return f.value;
};
const lowHigh = (id: string): [number, number] => {
  const f = getFigure(id);
  if (f.low === undefined || f.high === undefined) throw new Error(`${id} has no range`);
  return [f.low, f.high];
};

/**
 * Water consumed per kWh of grid electricity (L/kWh), bracketing where a provider's data centres may be:
 * low = lowest US grid region (Texas), central = US average, high = generation-weighted average of 47 countries.
 */
export const EWIF_IDS = ["WRI-2020-EWIF-TEXAS", "WRI-2020-EWIF-US", "WRI-2020-EWIF-GLOBAL"] as const;
export const ewif: Range = range(
  val("WRI-2020-EWIF-TEXAS") * LITRES_PER_US_GALLON,
  val("WRI-2020-EWIF-US") * LITRES_PER_US_GALLON,
  val("WRI-2020-EWIF-GLOBAL") * LITRES_PER_US_GALLON,
);

const unavailable = (note: string): PerPromptEstimate => ({ basis: "unavailable", figureIds: [], note });
const reported = (id: string, note: string): PerPromptEstimate => ({ basis: "reported", ml: point(val(id)), figureIds: [id], note });

function allUnavailable(note: string): Record<CalcBoundary, PerPromptEstimate> {
  return { "on-site": unavailable(note), "on-site-plus-electricity": unavailable(note), lifecycle: unavailable(note) };
}

function geoMid(lo: number, hi: number) {
  return Math.sqrt(lo * hi);
}

// ---------------------------------------------------------------- providers

const googleNoAverage =
  "Google publishes only the median prompt. Long or demanding prompts use more, but Google has not said how much more, so we can't estimate a mixed workload.";

const google: ProviderOption = {
  id: "google",
  name: "Google Gemini",
  maker: "Google",
  published: true,
  reference: "Gemini Apps text prompts, measured May 2025",
  estimates: {
    everyday: {
      "on-site": reported(
        "GOOGLE-2025-WATER-MEDIAN",
        "Google's figure for its median Gemini Apps text prompt: measured energy multiplied by its data centres' average cooling water use. It does not include water used to generate the electricity.",
      ),
      "on-site-plus-electricity": {
        basis: "derived",
        ml: withElectricity(point(val("GOOGLE-2025-WATER-MEDIAN")), point(val("GOOGLE-2025-ENERGY-MEDIAN")), ewif),
        figureIds: ["GOOGLE-2025-WATER-MEDIAN", "GOOGLE-2025-ENERGY-MEDIAN", ...EWIF_IDS],
        note: "Google's on-site water plus our estimate of power-plant water: its 0.24 Wh per prompt multiplied by grid water use per kWh. Because we don't know which grids supplied the electricity, the range runs from the lowest US grid region to the average of 47 countries, centred on the US average.",
      },
      lifecycle: unavailable("Google has not published the water used to manufacture its hardware or build its data centres."),
    },
    mixed: allUnavailable(googleNoAverage),
  },
};

const openai: ProviderOption = {
  id: "openai",
  name: "OpenAI ChatGPT",
  maker: "OpenAI",
  published: true,
  reference: "ChatGPT and Codex queries, July 2026",
  estimates: {
    everyday: {
      "on-site": reported(
        "OPENAI-2026-ONSITE-MEDIAN",
        "OpenAI's median on-site water per query. It is tiny because water use varies widely between data centres; OpenAI attributes this partly to different cooling systems, some of which recirculate water.",
      ),
      "on-site-plus-electricity": {
        basis: "derived",
        ml: point(val("OPENAI-2026-ONSITE-MEDIAN") + val("OPENAI-2026-ELECWATER-MEDIAN")),
        figureIds: ["OPENAI-2026-ONSITE-MEDIAN", "OPENAI-2026-ELECWATER-MEDIAN"],
        note: "OpenAI's median on-site water plus its median power-plant water (measured at US sites only). OpenAI cautions that separate medians don't strictly add up, so treat this as approximate.",
      },
      lifecycle: unavailable("OpenAI's figures exclude manufacturing chips and building data centres."),
    },
    mixed: {
      "on-site": reported(
        "OPENAI-2026-ONSITE-MEAN",
        "OpenAI's average on-site water per query. The average is far above the median because a small share of long, demanding jobs, such as coding agents, use much more.",
      ),
      "on-site-plus-electricity": {
        basis: "derived",
        ml: point(val("OPENAI-2026-ONSITE-MEAN") + val("OPENAI-2026-ELECWATER-MEAN")),
        figureIds: ["OPENAI-2026-ONSITE-MEAN", "OPENAI-2026-ELECWATER-MEAN"],
        note: "OpenAI's average on-site water plus its average power-plant water. Averages can be added, but the power-plant part covers US sites only.",
      },
      lifecycle: unavailable("OpenAI's figures exclude manufacturing chips and building data centres."),
    },
  },
};

const mistralSplit = "Mistral has published a lifecycle figure only; it has not split out on-site or power-plant water.";
const mistral: ProviderOption = {
  id: "mistral",
  name: "Mistral Le Chat",
  maker: "Mistral AI",
  published: true,
  reference: "One 400-token response, lifecycle analysis 2025",
  estimates: {
    everyday: {
      "on-site": unavailable(mistralSplit),
      "on-site-plus-electricity": unavailable(mistralSplit),
      lifecycle: reported(
        "MISTRAL-2025-RESPONSE",
        "Mistral's lifecycle figure for one 400-token Le Chat response, including manufacturing hardware and generating electricity. The full report is not public.",
      ),
    },
    mixed: allUnavailable("Mistral's figure is for a single 400-token response. It has not published figures for longer or more demanding tasks."),
  },
};

// "Other": the spread of published per-prompt figures at each boundary. No central value is claimed.
const onsiteLo = val("OPENAI-2026-ONSITE-MEDIAN");
const onsiteHi = val("LI-2025-GPT3-ONSITE-US");
const elecLo = val("OPENAI-2026-ONSITE-MEDIAN") + val("OPENAI-2026-ELECWATER-MEDIAN");
const [, elecHi] = lowHigh("LI-2025-GPT3-LOCATIONS");
const otherEstimates: Record<CalcBoundary, import("@/lib/calc").PerPromptEstimate> = {
  "on-site": {
    basis: "studies",
    ml: range(onsiteLo, geoMid(onsiteLo, onsiteHi), onsiteHi),
    figureIds: ["OPENAI-2026-ONSITE-MEDIAN", "LI-2025-GPT3-ONSITE-US"],
    note: "Without a figure for your AI, we show the spread of published per-prompt figures: from OpenAI's 2026 median to Li et al.'s 2023 estimate for GPT-3 at a US-average data centre. The true value for your AI could be anywhere in this range.",
  },
  "on-site-plus-electricity": {
    basis: "studies",
    ml: range(elecLo, geoMid(elecLo, elecHi), elecHi),
    figureIds: ["OPENAI-2026-ONSITE-MEDIAN", "OPENAI-2026-ELECWATER-MEDIAN", "LI-2025-GPT3-LOCATIONS"],
    note: "The spread of published per-prompt figures including power-plant water: from OpenAI's 2026 medians to Li et al.'s highest-location estimate for GPT-3. Older models on older hardware sit at the top of this range.",
  },
  lifecycle: unavailable("Only Mistral has published a lifecycle per-prompt figure. One company's figure is not a sound basis for estimating other AI systems."),
};
const other: ProviderOption = {
  id: "other",
  name: "Another AI, or not sure",
  maker: "Any AI",
  published: false,
  reference: "The range published studies give",
  estimates: { everyday: otherEstimates, mixed: otherEstimates },
};

/**
 * Popular AIs whose makers have not published a per-prompt water figure in any source we hold. They are listed so
 * people can find their AI, and they get exactly the same study range as "Another AI": no figure is invented.
 */
const withoutFigure = (id: string, name: string, maker: string): ProviderOption => ({
  id,
  name,
  maker,
  published: false,
  reference: `We have no per-prompt water figure from ${maker}, so this is the range published studies give`,
  estimates: { everyday: otherEstimates, mixed: otherEstimates },
});
const unpublished: ProviderOption[] = [
  withoutFigure("claude", "Claude", "Anthropic"),
  withoutFigure("copilot", "Microsoft Copilot", "Microsoft"),
  withoutFigure("meta-ai", "Meta AI", "Meta"),
  withoutFigure("grok", "Grok", "xAI"),
  withoutFigure("deepseek", "DeepSeek", "DeepSeek"),
  withoutFigure("perplexity", "Perplexity", "Perplexity"),
];

// ---------------------------------------------------------------- comparators (direct household use only)

const comparators: Comparator[] = [
  { id: "glass", label: "glass of water (250 mL)", plural: "glasses of water (250 mL)", ml: 250 },
  { id: "bottle", label: "half-litre bottle", plural: "half-litre bottles", ml: 500 },
  { id: "flush", label: "flush of an efficient toilet", plural: "flushes of an efficient toilet", ml: val("EPA-TOILET-WATERSENSE") * LITRES_PER_US_GALLON * 1000, figureId: "EPA-TOILET-WATERSENSE" },
  { id: "washer", label: "load in an efficient washing machine", plural: "loads in an efficient washing machine", ml: val("ENERGYSTAR-WASHER-LOAD") * LITRES_PER_US_GALLON * 1000, figureId: "ENERGYSTAR-WASHER-LOAD" },
  { id: "shower", label: "eight-minute shower", plural: "eight-minute showers", ml: val("EPA-SHOWER") * LITRES_PER_US_GALLON * 1000, figureId: "EPA-SHOWER" },
];

export const PROFILES: { id: ProfileId; label: string; help: string }[] = [
  { id: "everyday", label: "Everyday questions and writing", help: "Most of my prompts are short or medium. Uses providers' median (typical) prompt." },
  { id: "mixed", label: "Including long or demanding work", help: "Coding agents, long documents or research tasks too. Uses providers' average, which includes these heavier jobs." },
];

export function getCalculatorData(): CalculatorData {
  const providers = [google, openai, mistral, ...unpublished, other];
  const used = new Set<string>();
  for (const p of providers)
    for (const prof of Object.values(p.estimates)) for (const e of Object.values(prof)) e.figureIds.forEach((id) => used.add(id));
  comparators.forEach((c) => c.figureId && used.add(c.figureId));
  const figureRefs = Object.fromEntries(
    figures.filter((f) => used.has(f.id)).map((f) => [f.id, { id: f.id, sourceId: f.sourceId, label: f.label }]),
  );
  return { providers, profiles: PROFILES, comparators, figureRefs };
}
