"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { SourceLink } from "@/components/SourceLink";
import type { BoundaryT } from "@/data/schema";
import { BOUNDARY_LABEL } from "@/components/Evidence";
import { rangeText, volumeText } from "@/lib/format";
import { labelPlacement, monoWidth, useChartWidth } from "./useChartWidth";
import { ScrollRegion } from "@/components/ScrollRegion";

export interface ChartRow {
  id: string;
  label: string; // "Google · Gemini Apps"
  detail: string; // sentence shown in tooltip and table
  boundary?: BoundaryT; // absent when no data
  low?: number; // mL
  high?: number; // mL
  value?: number; // mL, single reported value
  sourceId?: string;
  method?: string;
}

const SWATCH: Partial<Record<BoundaryT, string>> = {
  "on-site": "var(--boundary-1)",
  "on-site-plus-electricity": "var(--boundary-2)",
  lifecycle: "var(--boundary-3)",
};

/**
 * Per-prompt figures on one log axis, coloured by boundary. Rows are never sorted by value:
 * figures at different boundaries are not a ranking.
 */
export function PerPromptChart({ rows, title, guessMl, caption }: { rows: ChartRow[]; title: string; guessMl?: number; caption?: string }) {
  const uid = useId();
  const [asTable, setAsTable] = useState(false);
  const [tip, setTip] = useState<string | null>(null);

  const vals = rows.flatMap((r) => [r.low, r.high, r.value].filter((v): v is number => v !== undefined));
  if (guessMl) vals.push(guessMl);
  const minExp = Math.floor(Math.log10(Math.min(...vals, 0.1)));
  const maxExp = Math.ceil(Math.log10(Math.max(...vals, 10)));
  const ticks = Array.from({ length: maxExp - minExp + 1 }, (_, i) => Math.pow(10, minExp + i));

  const { ref, width: W, narrow } = useChartWidth();
  const X0 = narrow ? 8 : Math.min(280, Math.round(W * 0.3));
  const X1 = W - (narrow ? 16 : 96);
  const rowH = narrow ? 66 : 56;
  const top = guessMl !== undefined ? 34 : 16;
  const axisY = top + rows.length * rowH + 4;
  const H = axisY + 34;
  const x = (v: number) => X0 + ((Math.log10(v) - minExp) / (maxExp - minExp)) * (X1 - X0);
  const tickEvery = (X1 - X0) / Math.max(1, ticks.length - 1) < 66 ? 2 : 1;
  const tickSize = narrow ? 13 : 15;

  const summary =
    `${title}. Log scale. ` +
    rows
      .map((r) =>
        r.boundary ? `${r.label}, ${BOUNDARY_LABEL[r.boundary]}: ${r.value !== undefined ? volumeText(r.value) : rangeText(r.low!, r.high!)}` : `${r.label}: no published data`,
      )
      .join(". ") +
    (guessMl ? `. Your guess: ${volumeText(guessMl)}.` : "");

  return (
    <figure className="m-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" aria-label="Legend">
          {(["on-site", "on-site-plus-electricity", "lifecycle"] as const).map((b) => (
            <span key={b} className="chip">
              <span aria-hidden className="inline-block h-2.5 w-2.5" style={{ background: SWATCH[b] }} />
              {BOUNDARY_LABEL[b]}
            </span>
          ))}
          {guessMl !== undefined && (
            <span className="chip">
              <span aria-hidden className="inline-block h-2.5 w-2.5" style={{ background: "var(--accent)" }} />
              Your guess
            </span>
          )}
        </div>
        <button type="button" className="btn btn-secondary text-[16px]" aria-pressed={asTable} onClick={() => setAsTable((t) => !t)}>
          {asTable ? "Show as chart" : "Show as table"}
        </button>
      </div>

      {asTable ? (
        <ScrollRegion label={title} className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-[16px]">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-border">
                {["Source", "Boundary", "Water per prompt", "Details"].map((h) => (
                  <th key={h} scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border align-top">
                  <th scope="row" className="py-3 pr-3 font-bold">{r.label}</th>
                  <td className="py-3 pr-3">{r.boundary ? BOUNDARY_LABEL[r.boundary] : "—"}</td>
                  <td className="py-3 pr-3 font-mono tabular whitespace-nowrap">
                    {r.boundary ? (r.value !== undefined ? volumeText(r.value) : rangeText(r.low!, r.high!)) : "No published data"}
                  </td>
                  <td className="py-3 text-ink-secondary">
                    {r.detail} {r.sourceId && <SourceLink id={r.sourceId} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      ) : (
        <div className="relative mt-4" ref={ref}>
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="group" aria-label={summary} className="block max-w-full overflow-visible">
            <defs>
              <pattern id={`${uid}-hatch`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="6" height="6" fill="var(--chart-nodata)" />
                <line x1="0" y1="0" x2="0" y2="6" stroke="var(--border-strong)" strokeWidth="1.5" />
              </pattern>
            </defs>
            {ticks.map((t, i) => (
              <g key={t}>
                <line x1={x(t)} x2={x(t)} y1={top - 8} y2={axisY} stroke="var(--chart-grid)" />
                {i % tickEvery === 0 && (
                  <text x={x(t)} y={axisY + 24} textAnchor={i === 0 && narrow ? "start" : i === ticks.length - 1 && narrow ? "end" : "middle"} fontSize={tickSize} fill="var(--ink-secondary)">
                    {volumeText(t)}
                  </text>
                )}
              </g>
            ))}
            <line x1={X0} x2={X1} y1={axisY} y2={axisY} stroke="var(--border-strong)" />
            {rows.map((r, i) => {
              const rowTop = top + i * rowH;
              const y = narrow ? rowTop + 44 : rowTop + rowH / 2;
              const sw = r.boundary ? SWATCH[r.boundary] : undefined;
              const lab = r.boundary ? (r.value !== undefined ? volumeText(r.value) : rangeText(r.low!, r.high!)) : "No published data";
              const rightX = r.value !== undefined ? x(r.value) + 9 : r.high !== undefined ? x(r.high) : 0;
              const leftX = r.value !== undefined ? x(r.value) - 9 : r.low !== undefined ? x(r.low) : 0;
              const place = labelPlacement(rightX, 8, lab, 15, W);
              const labelX = place.anchor === "start" ? place.x : leftX - 8;
              const show = () => setTip(`${r.label}: ${r.detail}`);
              const noDataW = Math.min(180, X1 - X0 - 8);
              return (
                <g key={r.id} style={{ "--i": i } as React.CSSProperties} tabIndex={0} role="img" aria-label={`${r.label}: ${lab}. ${r.detail}`} onMouseEnter={show} onFocus={show} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} className="outline-none focus-visible:[&_.hit]:stroke-[var(--focus)] focus-visible:[&_.hit]:[stroke-width:3]">
                  <rect x={0} y={rowTop} width={W} height={rowH} fill="transparent" />
                  <text x={narrow ? X0 : 0} y={narrow ? rowTop + 20 : y + 6} fontSize={narrow ? 16 : 17} fill="var(--ink)">
                    {r.label}
                  </text>
                  {!r.boundary ? (
                    <>
                      <rect className="hit" x={X0} y={y - 10} width={X1 - X0} height={20} fill={`url(#${uid}-hatch)`} />
                      <rect x={(X0 + X1) / 2 - noDataW / 2} y={y - 12} width={noDataW} height={24} fill="var(--surface-raised)" />
                      <text x={(X0 + X1) / 2} y={y + 5} textAnchor="middle" fontSize="15" fontFamily="var(--font-mono)" fill="var(--ink)">
                        No published data
                      </text>
                    </>
                  ) : r.value !== undefined ? (
                    <circle className="hit" cx={x(r.value)} cy={y} r={9} fill={sw} stroke="var(--surface-raised)" strokeWidth={2} />
                  ) : (
                    <>
                      <rect className="grow" x={x(r.low!)} y={y - 10} width={Math.max(4, x(r.high!) - x(r.low!))} height={20} fill="var(--chart-band)" />
                      <rect className="hit grow" x={x(r.low!)} y={y - 10} width={Math.max(4, x(r.high!) - x(r.low!))} height={20} fill="none" stroke={sw} strokeWidth={2} />
                    </>
                  )}
                  {r.boundary && (
                    <text x={labelX} y={y + 5} textAnchor={place.anchor} fontSize="15" fontFamily="var(--font-mono)" fill="var(--ink)">
                      {lab}
                    </text>
                  )}
                </g>
              );
            })}
            {guessMl !== undefined && (() => {
              const gx = x(guessMl);
              const text = `Your guess · ${volumeText(guessMl)}`;
              const tw = monoWidth(text, 14) * 0.95;
              const anchor = gx + tw / 2 > W ? "end" : gx - tw / 2 < 0 ? "start" : "middle";
              return (
                <g aria-hidden>
                  <line x1={gx} x2={gx} y1={top - 8} y2={axisY} stroke="var(--accent)" strokeWidth={2} strokeDasharray="4 4" />
                  <text x={anchor === "end" ? gx + 4 : anchor === "start" ? gx - 4 : gx} y={top - 14} textAnchor={anchor} fontSize="14" fontWeight="700" fill="var(--accent-text)">
                    {text}
                  </text>
                </g>
              );
            })()}
          </svg>
          <p role="status" aria-live="polite" className="min-h-[1.6em] text-[16px] text-ink-secondary">
            {tip ?? <span className="text-ink-muted">Hover or tab to a row for details.</span>}
          </p>
        </div>
      )}
      <figcaption className="mt-2 text-[14px] text-ink-muted">{caption ?? "Log scale: each gridline is ten times the one before. Rows are sources, not a ranking."}</figcaption>
    </figure>
  );
}
