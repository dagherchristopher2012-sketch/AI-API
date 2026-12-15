"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ScrollRegion } from "@/components/ScrollRegion";

export interface StressCategory {
  cat: number;
  label: string;
  range: string;
}

interface Geo {
  width: number;
  height: number;
  countries: { iso3: string; name: string; d: string }[];
}

/** Aqueduct uses GADM codes; Natural Earth uses a few different ones. */
const CODE_ALIAS: Record<string, string> = { KOS: "XKO" };

const fill = (cat: number | null | undefined) => (cat === null || cat === undefined ? undefined : `var(--stress-${cat + 1})`);

/**
 * Countries coloured by WRI Aqueduct baseline water stress. The outline (about 45 KB compressed)
 * loads only when the map scrolls near the screen. Keyboard and screen-reader users get the
 * country finder and the full table instead of 176 tab stops.
 */
export function StressMap({ categories, countries }: { categories: StressCategory[]; countries: { iso3: string; name: string; cat: number | null }[] }) {
  const uid = useId();
  const box = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [failed, setFailed] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [picked, setPicked] = useState<string>("");
  const [asTable, setAsTable] = useState(false);
  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries]);

  useEffect(() => {
    const el = box.current;
    if (!el || geo) return;
    const load = () =>
      fetch("/data/geo/world-110m.json")
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then(setGeo)
        .catch(() => setFailed(true));
    if (!("IntersectionObserver" in window)) return void load();
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        io.disconnect();
        load();
      }
    }, { rootMargin: "400px" });
    io.observe(el);
    return () => io.disconnect();
  }, [geo]);

  const active = hover ?? picked;
  const info = active ? byIso.get(CODE_ALIAS[active] ?? active) : undefined;
  const activeName = active ? (info?.name ?? geo?.countries.find((c) => c.iso3 === active)?.name ?? active) : null;
  const catLabel = (cat: number | null | undefined) => (cat === null || cat === undefined ? "No data" : `${categories[cat]!.label} (${categories[cat]!.range})`);
  const sorted = useMemo(() => [...countries].sort((a, b) => (b.cat ?? -1) - (a.cat ?? -1) || a.name.localeCompare(b.name)), [countries]);

  return (
    <figure className="m-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Legend: baseline water stress">
          {categories.map((c) => (
            <span key={c.cat} className="inline-flex items-center gap-2 text-[15px]">
              <span aria-hidden className="inline-block h-3.5 w-5 rounded-[3px]" style={{ background: fill(c.cat) }} />
              {c.label} <span className="text-ink-muted">{c.range}</span>
            </span>
          ))}
          <span className="inline-flex items-center gap-2 text-[15px]">
            <span aria-hidden className="inline-block h-3.5 w-5 rounded-[3px] border border-border-strong bg-[var(--chart-nodata)]" />
            No data
          </span>
        </div>
        <button type="button" className="btn btn-secondary text-[16px]" aria-pressed={asTable} onClick={() => setAsTable((t) => !t)}>
          {asTable ? "Show as map" : "Show as table"}
        </button>
      </div>

      {asTable ? (
        <ScrollRegion label="Water stress by country" className="mt-4 max-h-[560px] overflow-auto rounded-lg border border-border">
          <table className="w-full border-collapse text-left text-[16px]">
            <caption className="sr-only">Baseline water stress by country, most stressed first</caption>
            <thead className="sticky top-0 bg-surface-raised">
              <tr className="border-b border-border">
                <th scope="col" className="label-mono px-3 py-2 font-medium text-ink-muted">Country</th>
                <th scope="col" className="label-mono px-3 py-2 font-medium text-ink-muted">Baseline water stress</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((c) => (
                <tr key={c.iso3} className="border-b border-border">
                  <th scope="row" className="px-3 py-2 font-normal">{c.name}</th>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden className="inline-block h-3 w-4 rounded-[2px]" style={{ background: fill(c.cat) ?? "var(--chart-nodata)" }} />
                      {catLabel(c.cat)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      ) : (
        <>
          <label className="mt-4 grid max-w-[420px] gap-1 text-[16px] font-bold" htmlFor={`${uid}-find`}>
            Find a country
            <select
              id={`${uid}-find`}
              value={picked}
              onChange={(e) => setPicked(e.target.value)}
              className="h-11 rounded-md border border-border-strong bg-surface px-3 font-normal"
            >
              <option value="">Choose…</option>
              {countries.map((c) => <option key={c.iso3} value={c.iso3}>{c.name}</option>)}
            </select>
          </label>
          <p className="mt-3 min-h-[1.6em] text-[17px]" aria-live="polite">
            {activeName ? (
              <>
                <strong>{activeName}</strong>: {catLabel(info?.cat)}
              </>
            ) : (
              <span className="text-ink-muted">Hover over a country, or choose one above.</span>
            )}
          </p>
          <div ref={box} className="relative mt-2 w-full overflow-hidden rounded-lg bg-surface-alt" style={{ aspectRatio: geo ? `${geo.width} / ${geo.height}` : "1000 / 430" }}>
            {geo ? (
              <svg viewBox={`0 0 ${geo.width} ${geo.height}`} className="block h-full w-full" aria-hidden onMouseLeave={() => setHover(null)}>
                <defs>
                  <pattern id={`${uid}-nd`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="5" height="5" fill="var(--chart-nodata)" />
                    <line x1="0" y1="0" x2="0" y2="5" stroke="var(--border-strong)" strokeWidth="1" />
                  </pattern>
                </defs>
                {geo.countries.map((c) => {
                  const d = byIso.get(CODE_ALIAS[c.iso3] ?? c.iso3);
                  const on = active === c.iso3 || (active && CODE_ALIAS[c.iso3] === active);
                  return (
                    <path
                      key={c.iso3 + c.name}
                      d={c.d}
                      fill={fill(d?.cat) ?? `url(#${uid}-nd)`}
                      stroke={on ? "var(--ink)" : "var(--surface)"}
                      strokeWidth={on ? 1.6 : 0.5}
                      onMouseEnter={() => setHover(c.iso3)}
                    />
                  );
                })}
                {/* Redraw the highlighted country on top so its outline is not hidden by neighbours. */}
                {active &&
                  geo.countries
                    .filter((c) => c.iso3 === active || CODE_ALIAS[c.iso3] === active)
                    .map((c) => <path key="hl" d={c.d} fill="none" stroke="var(--ink)" strokeWidth={1.6} pointerEvents="none" />)}
              </svg>
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-center text-ink-secondary">
                {failed ? "The map could not load. The table view has the same data." : "Loading map…"}
              </div>
            )}
          </div>
        </>
      )}
      <figcaption className="mt-3 text-[14px] text-ink-muted">
        Country averages of WRI Aqueduct 4.0 baseline water stress (1979–2019), weighted by total water demand. A country average can hide very stressed
        and very wet basins. Map outline: Natural Earth. Antarctica is omitted.
      </figcaption>
    </figure>
  );
}
