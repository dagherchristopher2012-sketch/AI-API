import Link from "next/link";
import type { BoundaryT, Figure, Source } from "@/data/schema";

export const BOUNDARY_LABEL: Record<BoundaryT, string> = {
  "on-site": "On-site",
  "on-site-plus-electricity": "+ Electricity",
  lifecycle: "Lifecycle",
  "electricity-only": "Electricity",
  "household-direct": "Direct use",
  "product-lifecycle": "Product footprint",
};

export const BOUNDARY_HELP: Record<BoundaryT, string> = {
  "on-site": "Water consumed at the data centre, mostly for cooling.",
  "on-site-plus-electricity": "On-site water plus water consumed by power plants generating the electricity.",
  lifecycle: "Everything above plus water used to make the hardware and build the facilities.",
  "electricity-only": "Water consumed per unit of electricity generated.",
  "household-direct": "Water that comes out of a tap, shower or appliance.",
  "product-lifecycle": "All water used along a product's supply chain, including rain-fed farming.",
};

const BOUNDARY_SWATCH: Partial<Record<BoundaryT, string>> = {
  "on-site": "var(--boundary-1)",
  "on-site-plus-electricity": "var(--boundary-2)",
  lifecycle: "var(--boundary-3)",
};

export function BoundaryChip({ boundary }: { boundary: BoundaryT }) {
  const sw = BOUNDARY_SWATCH[boundary];
  return (
    <span className="chip" title={BOUNDARY_HELP[boundary]}>
      {sw && <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-[2px]" style={{ background: sw }} />}
      {BOUNDARY_LABEL[boundary]}
    </span>
  );
}

const METHOD_LABEL: Record<Figure["method"], string> = {
  measured: "Measured",
  modelled: "Modelled",
  mixed: "Measured + modelled",
  "reported-without-method": "Method not published",
};

export function MethodChip({ method }: { method: Figure["method"] }) {
  return <span className="chip">{METHOD_LABEL[method]}</span>;
}

export function IndependenceChip({ source }: { source: Source }) {
  return <span className="chip">{source.independence === "company-reported" ? "Company-reported" : "Independent"}</span>;
}

export function SourceChip({ id }: { id: string }) {
  return (
    <Link className="chip" href={`/research/#${id}`}>
      [{id}]
    </Link>
  );
}

/** The full evidence line for a figure: boundary → method → independence → source. */
export function FigureEvidence({ figure, source }: { figure: Figure; source: Source }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <BoundaryChip boundary={figure.boundary} />
      <MethodChip method={figure.method} />
      <IndependenceChip source={source} />
      <SourceChip id={source.id} />
    </div>
  );
}

export type Confidence = "high" | "medium" | "low";

export function ConfidenceMeter({ level }: { level: Confidence }) {
  const on = level === "high" ? 3 : level === "medium" ? 2 : 1;
  return (
    <span className="inline-flex items-center gap-2 text-[16px] text-ink-secondary">
      <span aria-hidden className="inline-flex items-end gap-[2px]">
        {[8, 12, 16].map((h, i) => (
          <i
            key={h}
            style={{ height: h }}
            className={`block w-[5px] rounded-[1px] ${i < on ? "bg-ink-secondary" : "outline outline-1 -outline-offset-1 outline-border-strong"}`}
          />
        ))}
      </span>
      {level[0]!.toUpperCase() + level.slice(1)} confidence
    </span>
  );
}
