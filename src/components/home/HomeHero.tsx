"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Droplet } from "lucide-react";
import { point, totals } from "@/lib/calc";
import { rangeText, roundSig, volumeText } from "@/lib/format";
import { availableBoundaries, resolveChoice, type CalcBoundary, type CalculatorData } from "@/lib/calculator-types";
import { loadUsage, saveUsage } from "@/lib/usage-store";
import { useEstimateSignal } from "@/lib/impact";
import { LightField } from "@/components/ui/light-field";
import { SourceLink } from "@/components/SourceLink";
import { AiPicker } from "@/components/ui/ai-picker";

const COUNTS: Record<CalcBoundary, string> = {
  "on-site": "Water used at the data centre",
  "on-site-plus-electricity": "Data-centre and power-plant water",
  lifecycle: "All water, including making the hardware",
};

/** Counts from the previous value to the new one; instant under reduced motion. */
function useCountUp(target: number, reduced: boolean) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (reduced) {
      setShown(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 700);
      const v = a + (target - a) * (1 - Math.pow(1 - k, 3));
      setShown(v);
      from.current = v;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);
  return shown;
}

/**
 * Home hero. Layout after Featurebase's hero (blue light field, centred two-tone headline, white and glass pills, a
 * white tool card rising out of the blue) with the card itself after Simple Analytics' chart card (label pill on the
 * edge, legend, bars, a "full picture" switch). Both captured on 21st.dev; all words and numbers are ours.
 */
export function HomeHero({ data }: { data: CalculatorData }) {
  const uid = useId();
  const [reduced, setReduced] = useState(false);
  const [providerId, setProviderId] = useState(data.providers[0]!.id);
  const [prompts, setPrompts] = useState(20);
  const [wide, setWide] = useState(false);
  const stored = useRef<ReturnType<typeof loadUsage>>({});

  useEffect(() => {
    const u = loadUsage();
    stored.current = u;
    if (u.providerId && data.providers.some((p) => p.id === u.providerId)) setProviderId(u.providerId);
    if (u.prompts !== undefined) setPrompts(u.prompts);
    if (u.boundary === "on-site-plus-electricity") setWide(true);
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [data.providers]);

  const provider = data.providers.find((p) => p.id === providerId)!;
  const base = resolveChoice(provider, "everyday", "on-site");
  const canWiden = availableBoundaries(provider, base.profile).includes("on-site-plus-electricity");
  const choice = wide && canWiden ? resolveChoice(provider, "everyday", "on-site-plus-electricity") : base;
  const est = provider.estimates[choice.profile][choice.boundary];
  const annual = est.ml ? totals(est.ml, { promptsPerDay: prompts, lengthFactor: point(1) }).annual : null;
  const isRange = est.basis === "studies";
  const shown = useCountUp(annual?.central ?? 0, reduced);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const s = stored.current;
    saveUsage({ providerId, prompts, profile: s.profile ?? "everyday", boundary: choice.boundary });
  }, [prompts, providerId, choice.boundary]);
  useEstimateSignal([prompts, providerId, choice.boundary]);

  // Bars: the reader's year beside single everyday uses, on one linear scale.
  const everyday = data.comparators.filter((c) => ["shower", "washer", "flush"].includes(c.id));
  const rows = [
    { id: "you", label: "Your AI use, a year", ml: annual?.central ?? 0, low: annual?.low, high: annual?.high, you: true, figureId: undefined as string | undefined },
    ...everyday.map((c) => ({ id: c.id, label: `One ${c.label.replace(/ \(.*\)$/, "")}`, ml: c.ml, low: undefined, high: undefined, you: false, figureId: c.figureId })),
  ];
  const sourceIds = [...new Set(est.figureIds.map((id) => data.figureRefs[id]?.sourceId).filter((x): x is string => Boolean(x)))];
  const homeSources = new Set(everyday.map((c) => data.figureRefs[c.figureId ?? ""]?.sourceId).filter(Boolean)).size;
  const max = Math.max(...rows.map((r) => r.high ?? r.ml), 1);
  const glasses = annual ? annual.central / 250 : 0;

  return (
    <section aria-labelledby={`${uid}-h`} className="on-blue -mt-[69px] rounded-b-[32px] pt-[69px] md:rounded-b-[40px]">
      <LightField />
      <div className="veil" />
      <div className="container-page pb-16 pt-16 text-center md:pb-24 md:pt-24">
        <h1 id={`${uid}-h`} className="two-tone hero-in mx-auto max-w-[1120px] text-[clamp(36px,4.6vw,60px)]">
          How much water does your AI use?
          <span>Less than you think. More than zero.</span>
        </h1>
        <p className="hero-in mx-auto mt-6 max-w-[56ch] text-[clamp(17px,1.5vw,19px)] leading-relaxed text-white/85" style={{ animationDelay: "80ms" }}>
          A free guide built on public research. Work out your own number, find the one change that saves the most, and check what you read.
        </p>
        <div className="hero-in mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: "160ms" }}>
          <a className="pill-white" href="#estimate">
            Work out your water
          </a>
          <Link className="pill-glass" href="/fact-check/">
            Check a claim
          </Link>
        </div>

        <div id="estimate" className="hero-in relative mx-auto mt-16 max-w-[1080px] scroll-mt-28 text-left text-ink md:mt-20" style={{ animationDelay: "260ms" }}>
          <div className="card-pop glow relative grid gap-8 p-6 pt-9 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10 md:p-10 md:pt-12">
            <span className="card-label">
              <Droplet size={13} aria-hidden /> Your year in water
            </span>

            <div className="grid content-start gap-6">
              <div>
                <label htmlFor={`${uid}-n`} className="text-[15px] font-medium text-ink-secondary">
                  AI prompts a day
                </label>
                <div className="mt-2 flex items-center gap-4">
                  <input
                    id={`${uid}-n`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={1000}
                    value={prompts}
                    onChange={(e) => setPrompts(Math.max(0, Math.min(1000, Math.round(Number(e.target.value) || 0))))}
                    className="field num w-24 text-center text-[22px] font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <input
                    type="range"
                    aria-label="Prompts a day (slider)"
                    min={0}
                    max={200}
                    value={Math.min(prompts, 200)}
                    onChange={(e) => setPrompts(Number(e.target.value))}
                    className="range w-full"
                    style={{ "--fill": `${(Math.min(prompts, 200) / 200) * 100}%` } as React.CSSProperties}
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <span id={`${uid}-ai`} className="text-[15px] font-medium text-ink-secondary">
                  AI you use most
                </span>
                <AiPicker options={data.providers} value={providerId} onChange={setProviderId} labelledBy={`${uid}-ai`} />
              </div>
              {canWiden && (
                <div className="flex items-center justify-between gap-4 rounded-xl bg-surface-alt px-4 py-3">
                  <span id={`${uid}-w`} className="text-[15px] text-ink-secondary">
                    Include power-plant water
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={wide}
                    aria-labelledby={`${uid}-w`}
                    onClick={() => setWide((w) => !w)}
                    className="relative h-7 w-12 flex-none rounded-full bg-border-strong transition-colors aria-checked:bg-primary"
                  >
                    <span className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${wide ? "translate-x-5" : ""}`} />
                  </button>
                </div>
              )}
              <p className="text-[14px] text-ink-muted">Your answers stay in this browser.</p>
            </div>

            <div className="grid content-start gap-5">
              <div>
                <p className="text-[14px] font-medium text-ink-muted">{COUNTS[choice.boundary]}</p>
                {annual && (
                  <>
                    <p aria-hidden className="num mt-1 text-[clamp(40px,5vw,60px)] font-bold leading-none tracking-[-0.03em] text-ink">
                      {isRange ? rangeText(annual.low, annual.high) : volumeText(shown)}
                      <span className="ml-2 text-[18px] font-medium tracking-normal text-ink-muted">a year</span>
                    </p>
                    <p className="sr-only" aria-live="polite">
                      {isRange ? rangeText(annual.low, annual.high) : volumeText(annual.central)} a year
                    </p>
                    <p className="mt-3 text-[15px] text-ink-secondary">
                      {glasses >= 0.5 && (
                        <>
                          {isRange ? "Mid-range is about" : "About"} {roundSig(glasses, 2).toLocaleString("en-GB")} glasses of water.{" "}
                        </>
                      )}
                      {isRange ? "Published studies give this range; there is no figure for your AI." : `${provider.reference}.`}
                    </p>
                  </>
                )}
              </div>

              <ul className="grid gap-3" aria-label="Your year beside everyday water use">
                {rows.map((r) => (
                  <li key={r.id} className="grid gap-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-[14px]">
                      <span className={r.you ? "font-semibold text-ink" : "text-ink-secondary"}>{r.label}</span>
                      <span className="num whitespace-nowrap font-semibold text-ink">
                        {r.you && isRange && r.low !== undefined && r.high !== undefined ? rangeText(r.low, r.high) : volumeText(r.ml)}
                      </span>
                    </div>
                    <div className="relative h-2.5 overflow-hidden rounded-full bg-surface-tint">
                      {r.you && r.low !== undefined && r.high !== undefined && isRange && (
                        <span
                          className="absolute inset-y-0 rounded-full bg-[var(--chart-band)]"
                          style={{ left: `${(r.low / max) * 100}%`, width: `${Math.max(((r.high - r.low) / max) * 100, 1)}%` }}
                        />
                      )}
                      <span
                        className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500"
                        style={{
                          width: `max(6px, ${(r.ml / max) * 100}%)`,
                          background: r.you ? "var(--water)" : "var(--chart-context)",
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border pt-4 text-[14px] text-ink-muted">
                <span>
                  Sources:{" "}
                  {sourceIds.map((id, i) => (
                    <span key={id}>
                      {i > 0 && ", "}
                      <SourceLink id={id} />
                    </span>
                  ))}
                  {homeSources > 0 && (
                    <>
                      {" "}
                      and <Link href="/research/">{homeSources} household-use sources</Link>
                    </>
                  )}
                </span>
                <Link className="link-arrow" href="/calculate/">
                  <span>Full estimate</span>
                  <ArrowRight size={16} aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
