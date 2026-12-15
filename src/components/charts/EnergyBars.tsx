"use client";
import { useId, useMemo, useState } from "react";
import { useChartWidth } from "./useChartWidth";
import { ScrollRegion } from "@/components/ScrollRegion";

export interface EnergyRow {
  id: string;
  model: string;
  provider: string;
  wh: number;
  low: number;
  high: number;
}

/**
 * Within-study comparison: one method, so ordering by value is meaningful here.
 * Bars use one colour; the ±1 SD whisker shows each model's uncertainty.
 */
export function EnergyBars({ rows, sourceNote }: { rows: EnergyRow[]; sourceNote: string }) {
  const uid = useId();
  const providers = useMemo(() => [...new Set(rows.map((r) => r.provider))], [rows]);
  const [shown, setShown] = useState<Set<string>>(new Set(providers));
  const [asTable, setAsTable] = useState(false);
  const visible = rows.filter((r) => shown.has(r.provider)).sort((a, b) => a.wh - b.wh);
  const max = Math.max(...rows.map((r) => r.high));
  const { ref, width: W, narrow } = useChartWidth();
  const X0 = narrow ? 0 : Math.min(240, Math.round(W * 0.3));
  const X1 = W - 56;
  const rowH = narrow ? 54 : 40;
  const H = visible.length * rowH + 40;
  const x = (v: number) => X0 + (v / max) * (X1 - X0);
  const ticks = (narrow ? [0, 1, 2, 3] : [0, 0.5, 1, 1.5, 2, 2.5, 3]).filter((t) => t <= max);

  return (
    <figure className="m-0">
      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="mb-2 text-[16px] font-bold">Show providers</legend>
        {providers.map((p) => (
          <label key={p} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border-strong px-3 text-[16px] has-[:checked]:border-primary has-[:checked]:bg-surface-tint">
            <input
              type="checkbox"
              checked={shown.has(p)}
              onChange={() => setShown((s) => {
                const n = new Set(s);
                if (n.has(p)) n.delete(p); else n.add(p);
                return n;
              })}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            {p}
          </label>
        ))}
        <button type="button" className="btn btn-secondary ml-auto text-[16px]" aria-pressed={asTable} onClick={() => setAsTable((t) => !t)}>
          {asTable ? "Show as chart" : "Show as table"}
        </button>
      </fieldset>
      {visible.length === 0 ? (
        <p className="mt-4 text-ink-secondary">Choose at least one provider.</p>
      ) : asTable ? (
        <ScrollRegion label="Energy per query, as a table" className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-[16px]">
            <thead>
              <tr className="border-b border-border">
                {["Model", "Provider", "Energy per short prompt", "± 1 standard deviation"].map((h) => (
                  <th key={h} scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id} className="border-b border-border">
                  <th scope="row" className="py-3 pr-3 font-bold">{r.model}</th>
                  <td className="py-3 pr-3">{r.provider}</td>
                  <td className="py-3 pr-3 font-mono tabular">{r.wh.toFixed(2)} Wh</td>
                  <td className="py-3 font-mono tabular">{r.low.toFixed(2)}–{r.high.toFixed(2)} Wh</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      ) : (
        <div ref={ref} className="mt-4">
        <svg className="block max-w-full" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-labelledby={`${uid}-d`}>
          <desc id={`${uid}-d`}>{visible.map((r) => `${r.model}: ${r.wh.toFixed(2)} Wh`).join(", ")}</desc>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={0} y2={H - 32} stroke="var(--chart-grid)" />
              <text x={x(t)} y={H - 10} textAnchor={t === 0 ? "start" : "middle"} fontSize="15" fill="var(--ink-secondary)">{t === ticks[ticks.length - 1] ? `${t} Wh` : t}</text>
            </g>
          ))}
          {visible.map((r, i) => {
            const y = i * rowH + (narrow ? 24 : 8);
            return (
              <g key={r.id}>
                <text x={0} y={narrow ? y - 4 : y + 18} fontSize="16" fill="var(--ink)">{r.model}</text>
                <path d={`M${X0},${y + 4} H${x(r.wh) - 4} a4,4 0 0 1 4,4 v12 a4,4 0 0 1 -4,4 H${X0} Z`} fill="var(--chart-1)" />
                <line x1={x(r.low)} x2={x(r.high)} y1={y + 14} y2={y + 14} stroke="var(--surface-raised)" strokeWidth={4} />
                <line x1={x(r.low)} x2={x(r.high)} y1={y + 14} y2={y + 14} stroke="var(--ink-secondary)" strokeWidth={1.5} />
                <line x1={x(r.low)} x2={x(r.low)} y1={y + 9} y2={y + 19} stroke="var(--ink-secondary)" strokeWidth={1.5} />
                <line x1={x(r.high)} x2={x(r.high)} y1={y + 9} y2={y + 19} stroke="var(--ink-secondary)" strokeWidth={1.5} />
                <text x={x(r.high) + 10} y={y + 19} fontSize="15" fontFamily="var(--font-mono)" fill="var(--ink)">{r.wh.toFixed(2)}</text>
              </g>
            );
          })}
        </svg>
        </div>
      )}
      <figcaption className="mt-2 text-[14px] text-ink-muted">{sourceNote}</figcaption>
    </figure>
  );
}
