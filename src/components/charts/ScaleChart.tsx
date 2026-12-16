"use client";
import { useState } from "react";
import Link from "next/link";
import { SourceLink } from "@/components/SourceLink";
import { volumeText } from "@/lib/format";
import { labelPlacement, useChartWidth } from "./useChartWidth";
import { ScrollRegion } from "@/components/ScrollRegion";

export interface ScaleRow {
  id: string;
  label: string;
  ml: number;
  /** Optional second mark on the same row, e.g. the blue-water part of a footprint. */
  part?: { ml: number; label: string };
  detail: string;
  sourceId?: string;
}

/**
 * Everyday quantities on one log axis. One series colour (plus an optional "part" mark in
 * slot 2), labelled directly, with a table view.
 */
export function ScaleChart({ rows, title, seriesLabel, partLabel }: { rows: ScaleRow[]; title: string; seriesLabel: string; partLabel?: string }) {
  const [asTable, setAsTable] = useState(false);
  const [tip, setTip] = useState<string | null>(null);
  const all = rows.flatMap((r) => [r.ml, r.part?.ml ?? r.ml]);
  const minExp = Math.floor(Math.log10(Math.min(...all)));
  const maxExp = Math.ceil(Math.log10(Math.max(...all)));
  const ticks = Array.from({ length: maxExp - minExp + 1 }, (_, i) => Math.pow(10, minExp + i));
  const { ref, width: W, narrow } = useChartWidth();
  const X0 = narrow ? 8 : Math.min(300, Math.round(W * 0.32));
  const X1 = W - (narrow ? 72 : 80);
  const rowH = narrow ? 62 : 48;
  const top = 8;
  const axisY = top + rows.length * rowH + 4;
  const H = axisY + 34;
  const x = (v: number) => X0 + ((Math.log10(v) - minExp) / (maxExp - minExp || 1)) * (X1 - X0);
  const tickEvery = (X1 - X0) / Math.max(1, ticks.length - 1) < 66 ? 2 : 1;

  return (
    <figure className="m-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" aria-label="Legend">
          <span className="chip">
            <span aria-hidden className="inline-block h-2.5 w-2.5" style={{ background: "var(--chart-1)" }} />
            {seriesLabel}
          </span>
          {partLabel && (
            <span className="chip">
              <span aria-hidden className="inline-block h-2.5 w-2.5" style={{ background: "var(--chart-3)" }} />
              {partLabel}
            </span>
          )}
        </div>
        <button type="button" className="btn btn-secondary text-[16px]" aria-pressed={asTable} onClick={() => setAsTable((t) => !t)}>
          {asTable ? "Show as chart" : "Show as table"}
        </button>
      </div>
      {asTable ? (
        <ScrollRegion label={title} className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-[16px]">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">Item</th>
                <th scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">{seriesLabel}</th>
                {partLabel && <th scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">{partLabel}</th>}
                <th scope="col" className="label-mono py-2 font-medium text-ink-muted">Source</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border align-top">
                  <th scope="row" className="py-3 pr-3 font-bold">{r.label}</th>
                  <td className="py-3 pr-3 font-mono tabular">{volumeText(r.ml)}</td>
                  {partLabel && <td className="py-3 pr-3 font-mono tabular">{r.part ? volumeText(r.part.ml) : "—"}</td>}
                  <td className="py-3 text-ink-secondary">
                    {r.detail} {r.sourceId && <SourceLink id={r.sourceId} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      ) : (
        <div className="mt-4" ref={ref}>
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block max-w-full" role="group" aria-label={`${title}. Log scale. ${rows.map((r) => `${r.label}: ${volumeText(r.ml)}${r.part ? `, of which ${r.part.label} ${volumeText(r.part.ml)}` : ""}`).join(". ")}.`}>
            {ticks.map((t, i) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={top} y2={axisY} stroke="var(--chart-grid)" />
                {i % tickEvery === 0 && (
                  <text x={x(t)} y={axisY + 24} textAnchor={i === 0 && narrow ? "start" : i === ticks.length - 1 && narrow ? "end" : "middle"} fontSize={narrow ? 13 : 15} fill="var(--ink-secondary)">{volumeText(t)}</text>
                )}
              </g>
            ))}
            <line x1={X0} x2={X1} y1={axisY} y2={axisY} stroke="var(--border-strong)" />
            {rows.map((r, i) => {
              const rowTop = top + i * rowH;
              const y = narrow ? rowTop + 42 : rowTop + rowH / 2;
              const lab = volumeText(r.ml);
              const place = labelPlacement(x(r.ml) + 8, 6, lab, 15, W);
              const show = () => setTip(`${r.label}: ${lab}. ${r.detail}`);
              return (
                <g key={r.id} style={{ "--i": i } as React.CSSProperties} tabIndex={0} role="img" aria-label={`${r.label}: ${lab}${r.part ? `, of which ${r.part.label} ${volumeText(r.part.ml)}` : ""}. ${r.detail}`} onMouseEnter={show} onFocus={show} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} className="outline-none focus-visible:[&_.hit]:stroke-[var(--focus)] focus-visible:[&_.hit]:[stroke-width:3]">
                  <rect x={0} y={rowTop} width={W} height={rowH} fill="transparent" />
                  <text x={narrow ? X0 : 0} y={narrow ? rowTop + 20 : y + 6} fontSize={narrow ? 16 : 17} fill="var(--ink)">{r.label}</text>
                  <line className="grow" x1={X0} x2={x(r.ml)} y1={y} y2={y} stroke="var(--chart-grid)" strokeWidth={2} />
                  {r.part && <circle cx={x(r.part.ml)} cy={y} r={7} fill="var(--chart-3)" stroke="var(--surface-raised)" strokeWidth={2} />}
                  <circle className="hit" cx={x(r.ml)} cy={y} r={8} fill="var(--chart-1)" stroke="var(--surface-raised)" strokeWidth={2} />
                  <text x={place.anchor === "start" ? place.x : x(r.ml) - 14} y={y + 5} textAnchor={place.anchor} fontSize="15" fontFamily="var(--font-mono)" fill="var(--ink)">{lab}</text>
                </g>
              );
            })}
          </svg>
          <p role="status" aria-live="polite" className="min-h-[1.6em] text-[16px] text-ink-secondary">
            {tip ?? <span className="text-ink-muted">Hover or tab to a row for details.</span>}
          </p>
        </div>
      )}
      <figcaption className="mt-2 text-[14px] text-ink-muted">Log scale: each gridline is ten times the one before.</figcaption>
    </figure>
  );
}
