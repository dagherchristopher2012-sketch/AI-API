/**
 * Research dataset schema — the single source of truth for every number on the site.
 *
 * Rules enforced here (the build fails if any is broken):
 *  - every figure names a source that exists, a boundary, a method, a verbatim quote and where it was found;
 *  - every source has a URL, a publication date, limitations and a last-verified date;
 *  - a figure is either a single value or a low–high range (never neither).
 */
import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "use YYYY-MM-DD");
const isoDateOrMonth = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/, "use YYYY, YYYY-MM or YYYY-MM-DD");
const id = z.string().regex(/^[A-Z0-9]+(-[A-Z0-9]+)*$/, "IDs are UPPER-KEBAB-CASE");

export const EvidenceType = z.enum([
  "peer-reviewed",
  "preprint",
  "company-report",
  "government-report",
  "intergovernmental-report",
  "ngo-report",
  "programme-guidance",
]);

export const Independence = z.enum(["company-reported", "independent"]);

/** What water a number counts. On-site ⊂ on-site + electricity ⊂ lifecycle. */
export const Boundary = z.enum([
  "on-site", // water consumed at the data centre (mostly cooling)
  "on-site-plus-electricity", // plus water consumed generating the electricity
  "lifecycle", // plus manufacturing hardware and building facilities
  "electricity-only", // water per kWh of grid electricity
  "household-direct", // water from a tap, shower, appliance
  "product-lifecycle", // full supply-chain water footprint of a product
]);

export const Metric = z.enum([
  "water-consumption", // water that evaporates or is otherwise not returned
  "water-withdrawal", // water taken from a source, some returned
  "water-footprint", // Water Footprint Network accounting (green + blue + grey)
  "blue-water-footprint", // the surface/groundwater part of a water footprint
  "energy",
  "water-intensity", // litres per kWh
  "other",
]);

export const Method = z.enum(["measured", "modelled", "mixed", "reported-without-method"]);

export const Phase = z.enum([
  "inference",
  "training",
  "facility-operations",
  "electricity",
  "household",
  "product",
]);

export const Unit = z.enum(["mL", "L", "m3", "Wh", "kWh", "L/kWh", "gal/kWh", "gal", "x", "billion L", "billion gal", "TWh", "%"]);

export const Topic = z.enum([
  "per-prompt",
  "training",
  "data-centres",
  "electricity",
  "methodology",
  "everyday-water",
  "water-stress",
  "solutions",
]);

export const SourceSchema = z.object({
  id,
  title: z.string().min(5),
  authors: z.array(z.string().min(2)).min(1),
  organisation: z.string().optional(),
  published: isoDateOrMonth,
  version: z.string().optional(),
  url: z.url(),
  evidenceType: EvidenceType,
  independence: Independence,
  review: z.string().optional(), // e.g. "third-party reviewed by …"
  summary: z.string().min(20),
  keyFindings: z.array(z.string().min(10)).min(1),
  limitations: z.array(z.string().min(10)).min(1),
  topics: z.array(Topic).min(1),
  lastVerified: isoDate,
  /** "primary": we read the original document. "secondary": only a summary was available — shown with a warning. */
  verification: z.enum(["primary", "secondary"]),
  licence: z.string().optional(),
});

export const FigureSchema = z
  .object({
    id,
    sourceId: id,
    label: z.string().min(5),
    metric: Metric,
    unit: Unit,
    value: z.number().nonnegative().optional(),
    low: z.number().nonnegative().optional(),
    high: z.number().nonnegative().optional(),
    per: z.string().min(3), // "median Gemini Apps text prompt"
    boundary: Boundary,
    phase: Phase,
    method: Method,
    freshwater: z.enum(["freshwater", "all-sources", "unspecified"]).default("unspecified"),
    year: z.number().int().min(1990).max(2100), // year the figure describes
    quote: z.string().min(10), // verbatim from the source
    location: z.string().min(2), // page, table or section
    /** When the source gives a bound rather than a value: "over 200 mL". */
    qualifier: z.enum(["over", "under", "about", "up to"]).optional(),
    notes: z.string().optional(),
    /** For model-level figures: the AI provider and model the figure describes. */
    provider: z.string().optional(),
    model: z.string().optional(),
  })
  .refine((f) => f.value !== undefined || (f.low !== undefined && f.high !== undefined), {
    message: "a figure needs a value or a low–high range",
  })
  .refine((f) => f.low === undefined || f.high === undefined || f.low <= f.high, {
    message: "low must be ≤ high",
  });

export const Verdict = z.enum([
  "supported",
  "partially-supported",
  "misleading",
  "unsupported",
  "insufficient-evidence",
]);

export const MythSchema = z.object({
  id,
  claim: z.string().min(10),
  verdict: Verdict,
  short: z.string().min(10), // one-sentence answer
  explanation: z.array(z.string().min(10)).min(1),
  evidence: z.array(z.object({ figureId: id.optional(), sourceId: id.optional(), note: z.string() })).min(1),
  limitations: z.array(z.string().min(10)).min(1),
  lastVerified: isoDate,
});

export const DatasetMetaSchema = z.object({
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  updated: isoDate,
  nextReviewDue: isoDate,
  maintainersNote: z.string(),
});

export type Source = z.infer<typeof SourceSchema>;
export type Figure = z.infer<typeof FigureSchema>;
export type Myth = z.infer<typeof MythSchema>;
export type BoundaryT = z.infer<typeof Boundary>;
export type VerdictT = z.infer<typeof Verdict>;
export type DatasetMeta = z.infer<typeof DatasetMetaSchema>;

/** Learn section: paired quiz forms. Each concept has one question in form A and one in form B. */
export const QuizItemSchema = z.object({
  id,
  concept: id,
  form: z.enum(["A", "B"]),
  question: z.string().min(10),
  options: z.array(z.string().min(1)).min(3).max(4),
  answer: z.number().int().min(0),
  explanation: z.string().min(20),
  figureIds: z.array(id).default([]),
  sourceIds: z.array(id).default([]),
}).refine((q) => q.answer < q.options.length, { message: "answer index out of range" });

export const LessonSchema = z.object({
  concept: id,
  title: z.string().min(5),
  body: z.array(z.string().min(20)).min(1),
  keyFigureId: id.optional(),
  link: z.object({ href: z.string().startsWith("/"), label: z.string() }).optional(),
});

export type QuizItem = z.infer<typeof QuizItemSchema>;
export type Lesson = z.infer<typeof LessonSchema>;

/** Solutions hub. Status says how far the evidence goes, not how good the idea is. */
export const SolutionSchema = z.object({
  id,
  audience: z.enum(["individuals", "schools", "businesses", "ai-companies"]),
  title: z.string().min(5),
  summary: z.string().min(20),
  actions: z.array(z.string().min(5)).min(1),
  status: z.enum(["proven", "emerging", "theoretical"]),
  statusReason: z.string().min(10),
  evidence: z.array(
    z.union([
      z.object({ sourceId: id, quote: z.string().min(10), location: z.string(), note: z.string().optional() }),
      z.object({ figureId: id, note: z.string() }),
    ]),
  ),
  tradeoffs: z.array(z.string()).default([]),
  link: z.object({ href: z.string().startsWith("/"), label: z.string() }).optional(),
  lastVerified: isoDate,
});

/** WRI Aqueduct baseline water stress, by country and (for the locations we show) by US state. */
const StressCat = z.number().int().min(0).max(4);
export const WaterStressSchema = z.object({
  sourceId: id,
  file: z.string(),
  indicator: z.string(),
  categories: z.array(z.object({ cat: StressCat, label: z.string(), range: z.string() })).length(5),
  countries: z.array(z.object({ iso3: z.string().regex(/^[A-Z]{3}$/), name: z.string(), cat: StressCat.nullable() })),
  regions: z.array(z.object({ id: z.string(), name: z.string(), country: z.string(), cat: StressCat })),
});

/** Li et al. Table 1: water intensity at Microsoft data-centre locations (2023). */
export const LocationsSchema = z.object({
  sourceId: id,
  location: z.string(),
  note: z.string(),
  locations: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      kind: z.enum(["average", "us-state", "country"]),
      stressRef: z.string().optional(),
      underConstruction: z.boolean(),
      pue: z.number().min(1),
      wueOnSite: z.number().min(0),
      ewif: z.number().min(0),
      perRequestMl: z.object({ onSite: z.number(), offSite: z.number(), total: z.number() }),
      quote: z.string(),
    }),
  ),
});

export type Solution = z.infer<typeof SolutionSchema>;
export type WaterStress = z.infer<typeof WaterStressSchema>;
export type Locations = z.infer<typeof LocationsSchema>;
