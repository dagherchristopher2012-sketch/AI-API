/**
 * Loads and validates the research dataset. Imported by pages at build time, so an
 * invalid dataset stops the build. Cross-references (figure → source, myth → figure)
 * are checked here too.
 */
import { z } from "zod";
import sourcesJson from "@data/sources.json";
import figuresJson from "@data/figures.json";
import mythsJson from "@data/myths.json";
import metaJson from "@data/meta.json";
import { DatasetMetaSchema, FigureSchema, MythSchema, SourceSchema, type Figure, type Myth, type Source } from "./schema";

function parseList<T>(name: string, schema: z.ZodType<T>, raw: unknown): T[] {
  const result = z.array(schema).safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid ${name}:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

export function loadDataset(raw = { sourcesJson, figuresJson, mythsJson, metaJson }) {
  const sources = parseList("data/sources.json", SourceSchema, raw.sourcesJson);
  const figures = parseList("data/figures.json", FigureSchema, raw.figuresJson);
  const myths = parseList("data/myths.json", MythSchema, raw.mythsJson);
  const meta = DatasetMetaSchema.parse(raw.metaJson);

  const errors: string[] = [];
  const dup = (ids: string[], what: string) => {
    const seen = new Set<string>();
    for (const i of ids) {
      if (seen.has(i)) errors.push(`duplicate ${what} id ${i}`);
      seen.add(i);
    }
  };
  dup(sources.map((s) => s.id), "source");
  dup(figures.map((f) => f.id), "figure");
  dup(myths.map((m) => m.id), "myth");

  const sourceIds = new Set(sources.map((s) => s.id));
  const figureIds = new Set(figures.map((f) => f.id));
  for (const f of figures) if (!sourceIds.has(f.sourceId)) errors.push(`figure ${f.id} cites missing source ${f.sourceId}`);
  for (const m of myths)
    for (const e of m.evidence) {
      if (!e.figureId && !e.sourceId) errors.push(`myth ${m.id} has evidence with no figure or source`);
      if (e.figureId && !figureIds.has(e.figureId)) errors.push(`myth ${m.id} cites missing figure ${e.figureId}`);
      if (e.sourceId && !sourceIds.has(e.sourceId)) errors.push(`myth ${m.id} cites missing source ${e.sourceId}`);
    }
  if (errors.length) throw new Error("Dataset cross-reference errors:\n" + errors.join("\n"));

  return { sources, figures, myths, meta };
}

const dataset = loadDataset();
export const sources: Source[] = dataset.sources;
export const figures: Figure[] = dataset.figures;
export const myths: Myth[] = dataset.myths;
export const meta = dataset.meta;

const sourceById = new Map(sources.map((s) => [s.id, s]));
const figureById = new Map(figures.map((f) => [f.id, f]));

export function getSource(id: string): Source {
  const s = sourceById.get(id);
  if (!s) throw new Error(`Unknown source ${id}`);
  return s;
}
export function getFigure(id: string): Figure {
  const f = figureById.get(id);
  if (!f) throw new Error(`Unknown figure ${id}`);
  return f;
}
export function figuresForSource(id: string): Figure[] {
  return figures.filter((f) => f.sourceId === id);
}
