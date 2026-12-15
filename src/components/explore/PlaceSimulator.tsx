"use client";
import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useChartWidth } from "@/components/charts/useChartWidth";
import { roundSig, volumeText } from "@/lib/format";
import type { StressCategory } from "./StressMap";
import { ScrollRegion } from "@/components/ScrollRegion";

export interface PlaceView {
  id: string;
  name: string;
  projected: boolean;
  wueOnSite: number;
  ewif: number;
  pue: number;
  onSiteMl: number;
  offSiteMl: number;
  totalMl: number;
  stress: number | null; // Aqueduct category 0–4 for the state or country
  stressArea: string | null; // "Washington (state)" etc.
}

const ON = "var(--boundary-1)";
const OFF = "var(--boundary-2)";
const COUNTS = [
  { n: 1_000, label: "1,000 requests" },
  { n: 1_000_000, label: "1 million requests" },
  { n: 1_000_000_000, label: "1 billion requests" },
];

function StressChip({ cat, categories }: { cat: number | null; categories: StressCategory[] }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[15px]">
      <span aria-hidden className="inline-block h-3 w-4 rounded-[2px] border border-border" style={{ background: cat === null ? "var(--chart-nodata)" : `var(--stress-${cat + 1})` }} />
      {cat === null ? "No data" : categories[cat]!.label}
    </span>
  );
}

const stressSentence = (cat: number | null, c: StressCategory[]) =>
  cat === null
    ? "No water-stress figure for this location (it is an average across many sites)."
    : `${c[cat]!.label} baseline water stress: water demand is ${c[cat]!.range} of the renewable supply available.`;

export function PlaceSimulator({ places, categories }: { places: PlaceView[]; categories: StressCategory[] }) {
  const uid = useId();
  const [sortBy, setSortBy] = useState<"water" | "stress">("water");
  const [asTable, setAsTable] = useState(false);
  const [a, setA] = useState("IRL");
  const [b, setB] = useState("USA-AZ");
  const [count, setCount] = useState(1_000_000);
  const { ref, width: W, narrow } = useChartWidth();

  const rows = useMemo(
    () =>
      [...places].sort((x, y) =>
        sortBy === "water" ? x.totalMl - y.totalMl : (y.stress ?? -1) - (x.stress ?? -1) || x.totalMl - y.totalMl,
      ),
    [places, sortBy],
  );
  const max = Math.max(...places.map((p) => p.totalMl));
  const labelW = narrow ? 0 : 170;
  const stressW = narrow ? 0 : 150;
  const X0 = labelW, X1 = W - stressW - 64;
  const rowH = narrow ? 52 : 34;
  const H = rows.length * rowH + 30;
  const x = (v: number) => X0 + (v / max) * (X1 - X0);
  const ticks = [0, 10, 20, 30, 40].filter((t) => t <= max);

  const pa = places.find((p) => p.id === a)!;
  const pb = places.find((p) => p.id === b)!;
  const litres = (p: PlaceView, part: "onSiteMl" | "offSiteMl" | "totalMl") => (p[part] * count) / 1000;
  const ratio = pb.totalMl / pa.totalMl;

  return (
    <div className="grid gap-12">
      <figure className="m-0 rounded-xl border border-border bg-surface-raised p-4 md:p-6">
        <h3 className="heading-3">Water per request at 18 data-centre locations</h3>
        <p className="measure mt-2 text-[16px] text-ink-secondary">
          The same GPT-3 request, estimated by Li et al. for Microsoft data-centre locations in 2023. Bars split water evaporated on site from water consumed
          at power plants. The right-hand column shows baseline water stress where the site is.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Legend">
            <span className="inline-flex items-center gap-2 text-[15px]"><span aria-hidden className="h-3 w-4 rounded-[2px]" style={{ background: ON }} /> On site (cooling)</span>
            <span className="inline-flex items-center gap-2 text-[15px]"><span aria-hidden className="h-3 w-4 rounded-[2px]" style={{ background: OFF }} /> At power plants</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <div role="group" aria-label="Sort" className="flex gap-1">
              {(["water", "stress"] as const).map((s) => (
                <button key={s} type="button" aria-pressed={sortBy === s} onClick={() => setSortBy(s)} className="btn btn-secondary px-3 text-[15px] aria-pressed:border-primary aria-pressed:bg-surface-tint">
                  {s === "water" ? "Sort by water" : "Sort by stress"}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-secondary px-3 text-[15px]" aria-pressed={asTable} onClick={() => setAsTable((t) => !t)}>
              {asTable ? "Show as chart" : "Show as table"}
            </button>
          </div>
        </div>
        {asTable ? (
          <ScrollRegion label="Water per request by location" className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-[16px]">
              <caption className="sr-only">Water per request by location, with local water stress</caption>
              <thead>
                <tr className="border-b border-border">
                  {["Location", "On site", "Power plants", "Total", "On-site L/kWh", "Grid L/kWh", "Water stress"].map((h) => (
                    <th key={h} scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-b border-border">
                    <th scope="row" className="py-2 pr-3 font-bold">{p.name}{p.projected ? " (projected)" : ""}</th>
                    <td className="py-2 pr-3 font-mono tabular">{roundSig(p.onSiteMl, 2)} mL</td>
                    <td className="py-2 pr-3 font-mono tabular">{roundSig(p.offSiteMl, 2)} mL</td>
                    <td className="py-2 pr-3 font-mono tabular">{roundSig(p.totalMl, 2)} mL</td>
                    <td className="py-2 pr-3 font-mono tabular">{p.wueOnSite}</td>
                    <td className="py-2 pr-3 font-mono tabular">{p.ewif}</td>
                    <td className="py-2"><StressChip cat={p.stress} categories={categories} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollRegion>
        ) : (
          <div ref={ref} className="mt-4">
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block max-w-full" role="img" aria-label={`Water per request by location, ${rows.map((p) => `${p.name}: ${roundSig(p.totalMl, 2)} mL`).join(", ")}.`}>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={x(t)} x2={x(t)} y1={0} y2={H - 26} stroke="var(--chart-grid)" />
                  <text x={x(t)} y={H - 6} textAnchor={t === 0 ? "start" : "middle"} fontSize="14" fill="var(--ink-secondary)">{t === ticks[ticks.length - 1] ? `${t} mL` : t}</text>
                </g>
              ))}
              {rows.map((p, i) => {
                const y = i * rowH + (narrow ? 26 : 8);
                const h = 18;
                return (
                  <g key={p.id}>
                    <text x={0} y={narrow ? y - 6 : y + 14} fontSize="15" fill="var(--ink)">{p.name}{p.projected ? "*" : ""}</text>
                    <rect x={x(0)} y={y} width={Math.max(0, x(p.onSiteMl) - x(0))} height={h} fill={ON} />
                    <rect x={x(p.onSiteMl) + (p.onSiteMl > 0 ? 2 : 0)} y={y} width={Math.max(0, x(p.totalMl) - x(p.onSiteMl) - 2)} height={h} rx={3} fill={OFF} />
                    <text x={x(p.totalMl) + 6} y={y + 14} fontSize="14" fontFamily="var(--font-mono)" fill="var(--ink)">{roundSig(p.totalMl, 2)}</text>
                    {!narrow && (
                      <foreignObject x={W - stressW} y={y - 2} width={stressW} height={22}>
                        <StressChip cat={p.stress} categories={categories} />
                      </foreignObject>
                    )}
                    {narrow && (
                      <text x={W} y={y - 6} textAnchor="end" fontSize="13" fill="var(--ink-secondary)">
                        {p.stress === null ? "No data" : categories[p.stress]!.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
        <figcaption className="mt-3 text-[14px] text-ink-muted">
          Li et al. 2025, Table 1 (modelled, GPT-3 on 2023 Microsoft sites). * Under construction in July 2023; figures projected by Microsoft. Water stress: WRI
          Aqueduct 4.0, state average for US sites, national average elsewhere. <Link href="/research/#LI-2025">[LI-2025]</Link>{" "}
          <Link href="/research/#WRI-AQUEDUCT-2023">[WRI-AQUEDUCT-2023]</Link>
        </figcaption>
      </figure>

      <section aria-labelledby={`${uid}-sim`}>
        <p className="label-mono text-ink-muted">Scarcity simulator</p>
        <h3 id={`${uid}-sim`} className="heading-2 mt-2">Same work, two places</h3>
        <p className="measure mt-2 text-ink-secondary">
          Pick two locations and an amount of work. The simulator shows how much water each would use, where that water is used, and how stressed the local
          supply is. It does not combine these into a single “impact score”: there is no agreed way to do that.
        </p>
        <form className="mt-6 grid gap-4 md:grid-cols-3" onSubmit={(e) => e.preventDefault()}>
          {([["Place A", a, setA], ["Place B", b, setB]] as const).map(([label, v, set]) => (
            <label key={label} className="grid gap-1 text-[16px] font-bold">
              {label}
              <select value={v} onChange={(e) => set(e.target.value)} className="h-11 rounded-md border border-border-strong bg-surface px-3 font-normal">
                {places.map((p) => <option key={p.id} value={p.id}>{p.name}{p.projected ? " (projected)" : ""}</option>)}
              </select>
            </label>
          ))}
          <label className="grid gap-1 text-[16px] font-bold">
            Amount of work
            <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="h-11 rounded-md border border-border-strong bg-surface px-3 font-normal">
              {COUNTS.map((c) => <option key={c.n} value={c.n}>{c.label}</option>)}
            </select>
          </label>
        </form>

        <div className="mt-6 grid gap-4 md:grid-cols-2" aria-live="polite">
          {[pa, pb].map((p, i) => {
            const tot = litres(p, "totalMl");
            const onShare = p.onSiteMl / p.totalMl;
            return (
              <div key={i} className="rounded-xl border border-border bg-surface-raised p-5">
                <p className="label-mono text-ink-muted">Place {i === 0 ? "A" : "B"}</p>
                <p className="heading-3 mt-1">{p.name}{p.projected ? " (projected)" : ""}</p>
                <p className="mt-3 font-mono text-[32px] leading-none tabular">{volumeText(tot * 1000)}</p>
                <div className="mt-3 flex h-4 w-full overflow-hidden rounded-[4px]" aria-hidden>
                  <div style={{ width: `${onShare * 100}%`, background: ON }} />
                  <div style={{ width: `${(1 - onShare) * 100}%`, background: OFF }} className={onShare > 0 ? "border-l-2 border-surface-raised" : ""} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-[16px]">
                  <div><dt className="text-ink-secondary">On site</dt><dd className="m-0 font-mono tabular">{volumeText(litres(p, "onSiteMl") * 1000)}</dd></div>
                  <div><dt className="text-ink-secondary">At power plants</dt><dd className="m-0 font-mono tabular">{volumeText(litres(p, "offSiteMl") * 1000)}</dd></div>
                </dl>
                <div className="mt-4 border-t border-border pt-3">
                  <StressChip cat={p.stress} categories={categories} />
                  <p className="mt-1 text-[16px] text-ink-secondary">{stressSentence(p.stress, categories)}</p>
                  {p.stressArea && <p className="mt-1 text-[14px] text-ink-muted">Average for {p.stressArea}.</p>}
                </div>
              </div>
            );
          })}
        </div>
        <div className="measure mt-5 grid gap-2 text-ink-secondary">
          {a === b ? (
            <p>Choose two different places to compare them.</p>
          ) : (
            <>
              <p>
                <strong className="text-ink">Volume:</strong>{" "}
                {Math.abs(ratio - 1) < 0.05
                  ? "both places use about the same amount of water."
                  : `${ratio > 1 ? pb.name : pa.name} uses about ${roundSig(ratio > 1 ? ratio : 1 / ratio, 2)} times as much water as ${ratio > 1 ? pa.name : pb.name}.`}
              </p>
              <p>
                <strong className="text-ink">Local supply:</strong>{" "}
                {pa.stress === null || pb.stress === null
                  ? "one of these has no water-stress figure, so we can't compare local conditions."
                  : pa.stress === pb.stress
                    ? "both are in the same water-stress category."
                    : `${pa.stress > pb.stress ? pa.name : pb.name} is in a more water-stressed area (${categories[Math.max(pa.stress, pb.stress)]!.label} against ${categories[Math.min(pa.stress, pb.stress)]!.label}).`}
                {pa.stress !== null && pb.stress !== null && pa.stress !== pb.stress && Math.abs(ratio - 1) >= 0.05 && (ratio > 1) === (pa.stress > pb.stress)
                  ? " Here the place that uses less water is the more stressed one: volume alone would point the wrong way."
                  : ""}
              </p>
              <p className="text-[16px]">
                On-site water comes from the local supply. Power-plant water is used wherever the electricity is generated, which can be far away.
              </p>
            </>
          )}
        </div>
        <p className="measure mt-4 text-[14px] text-ink-muted">
          Illustrative scenario, not a measurement. Per-request figures are Li et al.’s 2023 estimates for GPT-3; today’s models use much less per request
          (see <Link href="/calculate/">Calculate</Link>), so use this to compare places, not to size a real footprint. Nothing here says where your own
          requests are processed. Cooling choices change on-site water: the figures reflect each site’s cooling in 2023.
        </p>
      </section>
    </div>
  );
}
