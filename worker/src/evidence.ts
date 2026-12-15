/**
 * The evidence the claim checker may use: the site's own validated dataset, nothing else.
 * Built once per Worker instance; byte-identical across requests so the prompt prefix caches.
 */
import { figures, myths, sources, meta, getSource } from "@/data";
import { figureValueText } from "@/lib/format";

export const DATASET_VERSION = meta.version;

/** Compact, stable text of every source, figure and checked myth, keyed by ID. */
export function buildDigest(): string {
  const src = sources
    .map((s) => {
      const who = s.organisation ?? s.authors.join(", ");
      const flag = s.verification === "secondary" ? " [SECONDARY: read only in another document; do not rely on it alone]" : "";
      return `SOURCE ${s.id}: "${s.title}" by ${who}, ${s.published}. ${s.independence}, ${s.evidenceType}.${flag}\n  Limitations: ${s.limitations.join(" ")}`;
    })
    .join("\n");
  const figs = figures
    .map((f) => {
      const s = getSource(f.sourceId);
      return [
        `FIGURE ${f.id} (source ${s.id}): ${f.label} = ${figureValueText(f)} per ${f.per}.`,
        `  Boundary: ${f.boundary}. Metric: ${f.metric}. Phase: ${f.phase}. Method: ${f.method}. Year: ${f.year}.`,
        `  Quote: "${f.quote}"`,
        f.notes ? `  Note: ${f.notes}` : "",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");
  const ms = myths
    .map((m) => `CHECKED CLAIM ${m.id}: "${m.claim}" Verdict: ${m.verdict}. ${m.short} Limitations: ${m.limitations.join(" ")}`)
    .join("\n");
  return `DATASET VERSION ${DATASET_VERSION}\n\n## Sources\n${src}\n\n## Figures\n${figs}\n\n## Claims already checked\n${ms}`;
}

export const figureIds = new Set(figures.map((f) => f.id));
export const mythIds = new Set(myths.map((m) => m.id));

/** Public details of a figure, so the page shows our numbers, never the model's wording of them. */
export function figureCard(id: string) {
  const f = figures.find((x) => x.id === id)!;
  const s = getSource(f.sourceId);
  return {
    id: f.id,
    label: f.label,
    valueText: figureValueText(f),
    per: f.per,
    boundary: f.boundary,
    method: f.method,
    sourceId: s.id,
    sourceTitle: s.title,
    companyReported: s.independence === "company-reported",
  };
}

export function mythCard(id: string) {
  const m = myths.find((x) => x.id === id)!;
  return { id: m.id, claim: m.claim, verdict: m.verdict };
}
