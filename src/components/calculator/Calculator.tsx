"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AiPicker } from "@/components/ui/ai-picker";
import { loadUsage, saveUsage } from "@/lib/usage-store";
import { useEstimateSignal } from "@/lib/impact";
import Link from "next/link";
import { SourceLink } from "@/components/SourceLink";
import { point, totals, type Range } from "@/lib/calc";
import { rangeText, roundSig, volumeText } from "@/lib/format";
import { availableBoundaries, availableProfiles, resolveChoice, type CalcBoundary, type CalculatorData, type Comparator, type ProfileId } from "@/lib/calculator-types";
import { BOUNDARY_HELP, BOUNDARY_LABEL, ConfidenceMeter, type Confidence } from "@/components/Evidence";

const BASIS_LABEL = {
  reported: "Provider-reported figure",
  derived: "Our estimate from published figures",
  studies: "Range from published studies",
  unavailable: "No published data",
} as const;

const SWATCH: Record<CalcBoundary, string> = {
  "on-site": "var(--boundary-1)",
  "on-site-plus-electricity": "var(--boundary-2)",
  lifecycle: "var(--boundary-3)",
};

const PRESETS = [5, 20, 50, 100];

const COUNTS: Record<CalcBoundary, string> = {
  "on-site": "data-centre water",
  "on-site-plus-electricity": "data-centre and power-plant water",
  lifecycle: "everything, including making the hardware",
};

function confidenceFor(basis: string): Confidence {
  return basis === "reported" ? "medium" : "low";
}

function ResultFigure({ label, r, primary, rangeOnly }: { label: string; r: Range; primary?: boolean; rangeOnly?: boolean }) {
  const wrap = primary ? "py-4" : "border-t border-border py-4";
  if (rangeOnly) {
    return (
      <div className={wrap}>
        <p className="label-mono text-ink-muted">{label}</p>
        <p className={`mt-1 font-mono tabular text-ink ${primary ? "text-[32px] leading-[1.1] md:text-[36px]" : "text-[24px] leading-tight"}`}>{rangeText(r.low, r.high)}</p>
        {primary && <p className="mt-1 text-[16px] text-ink-secondary">Somewhere in this range. Without a figure for your AI we can't narrow it.</p>}
      </div>
    );
  }
  const single = roundSig(r.low) === roundSig(r.high);
  return (
    <div className={wrap}>
      <p className="label-mono text-ink-muted">{label}</p>
      <p className={`mt-1 font-mono tabular text-ink ${primary ? "text-[40px] leading-[1.05] md:text-[48px]" : "text-[28px] leading-tight"}`}>
        {single ? volumeText(r.central) : `≈ ${volumeText(r.central)}`}
      </p>
      {!single && <p className="mt-1 text-[16px] text-ink-secondary">Range {rangeText(r.low, r.high)}</p>}
    </div>
  );
}

function pickComparisons(ml: number, comps: Comparator[]) {
  // Keep comparisons that give a readable count (0.5 to 2,000), smallest unit first.
  return comps
    .map((c) => ({ c, n: ml / c.ml }))
    .filter(({ n }) => n >= 0.5 && n <= 2000)
    .slice(0, 3);
}

function countText(n: number) {
  return n >= 10 ? Math.round(roundSig(n, 2)).toLocaleString("en-GB") : String(roundSig(n, 2));
}

export function Calculator({ data }: { data: CalculatorData }) {
  const uid = useId();
  const [providerId, setProviderId] = useState(data.providers[0]!.id);
  const [prompts, setPrompts] = useState(20);
  const [profile, setProfile] = useState<ProfileId>("everyday");
  const [boundary, setBoundary] = useState<CalcBoundary>("on-site");

  // Restore earlier answers from this browser, then remember changes (localStorage only).
  const restored = useRef(false);
  useEffect(() => {
    const u = loadUsage();
    if (u.providerId && data.providers.some((p) => p.id === u.providerId)) setProviderId(u.providerId);
    if (u.prompts !== undefined) setPrompts(u.prompts);
    if (u.profile) setProfile(u.profile);
    if (u.boundary) setBoundary(u.boundary);
    restored.current = true;
  }, [data.providers]);
  useEffect(() => {
    if (restored.current) saveUsage({ providerId, prompts, profile, boundary });
  }, [providerId, prompts, profile, boundary]);
  useEstimateSignal([providerId, prompts, profile, boundary]);

  const provider = data.providers.find((p) => p.id === providerId)!;
  // Only offer choices with data; fall back to the nearest one that has it.
  const choice = resolveChoice(provider, profile, boundary);
  const profileOptions = data.profiles.filter((pr) => availableProfiles(provider).includes(pr.id));
  const boundaryOptions = availableBoundaries(provider, choice.profile);
  const est = provider.estimates[choice.profile][choice.boundary];
  const rangeOnly = est.basis === "studies";

  const result = useMemo(() => (est.ml ? totals(est.ml, { promptsPerDay: prompts, lengthFactor: point(1) }) : null), [est, prompts]);

  const refs = est.figureIds.map((id) => data.figureRefs[id]).filter((r): r is NonNullable<typeof r> => Boolean(r));
  const sourceIds = [...new Set(refs.map((r) => r.sourceId))];
  const tile =
    "choice relative grid min-h-11 cursor-pointer grid-cols-[18px_1fr] gap-x-3 text-left";

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_420px] lg:items-start">
      <form className="card glow grid gap-10 p-6 md:p-8" onSubmit={(e) => e.preventDefault()} aria-describedby={`${uid}-note`}>
        <p id={`${uid}-note`} className="sr-only">
          Your estimate updates as you change any answer.
        </p>

        <div>
          <h3 id={`${uid}-ai`} className="heading-3">
            Which AI do you mostly use?
          </h3>
          <AiPicker className="mt-3 max-w-[520px]" options={data.providers} value={providerId} onChange={setProviderId} labelledBy={`${uid}-ai`} />
          <p className="mt-2 text-[15px] text-ink-secondary">{data.providers.find((p) => p.id === providerId)?.reference}.</p>
        </div>

        <fieldset>
          <legend className="heading-3">How many prompts a day?</legend>
          <p className="mt-1 text-[16px] text-ink-secondary">A prompt is one message you send and the answer you get back.</p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <label className="sr-only" htmlFor={`${uid}-n`}>
              Prompts per day
            </label>
            <input
              id={`${uid}-n`}
              type="number"
              inputMode="numeric"
              min={0}
              max={1000}
              step={1}
              value={prompts}
              onChange={(e) => setPrompts(Math.max(0, Math.min(1000, Math.round(Number(e.target.value) || 0))))}
              className="field num !w-28 text-center text-[28px] font-bold"
            />
            <input
              type="range"
              aria-label="Prompts per day (slider, up to 200)"
              min={0}
              max={200}
              step={1}
              value={Math.min(prompts, 200)}
              onChange={(e) => setPrompts(Number(e.target.value))}
              className="range min-w-[200px] flex-1"
              style={{ "--fill": `${(Math.min(prompts, 200) / 200) * 100}%` } as React.CSSProperties}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPrompts(n)}
                aria-pressed={prompts === n}
                className="textbtn"
              >
                {n} a day
              </button>
            ))}
          </div>
        </fieldset>

        {profileOptions.length > 1 && (
        <fieldset>
          <legend className="heading-3">What do you use it for?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {profileOptions.map((pr) => (
              <label key={pr.id} className={tile}>
                <input className="sr-only" type="radio" name={`${uid}-profile`} value={pr.id} checked={choice.profile === pr.id} onChange={() => setProfile(pr.id)} />
                <span aria-hidden className="mark" />
                <span className="font-medium">{pr.label}</span>
                <span className="mt-1 text-[16px] leading-snug text-ink-secondary">{pr.help}</span>
              </label>
            ))}
          </div>
        </fieldset>
        )}

        {boundaryOptions.length > 1 && (
        <fieldset>
          <legend className="heading-3">Which water should we count?</legend>
          <p className="mt-1 text-[16px] text-ink-secondary">Studies draw the line in different places. Each step adds more of the water involved.</p>
          <div className={`mt-3 grid gap-3 ${boundaryOptions.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {boundaryOptions.map((b) => (
              <label key={b} className={tile}>
                <input className="sr-only" type="radio" name={`${uid}-b`} value={b} checked={choice.boundary === b} onChange={() => setBoundary(b)} />
                <span aria-hidden className="mark" />
                <span className="flex items-center gap-2 font-bold">
                  <span aria-hidden className="inline-block h-3 w-3 rounded-[3px]" style={{ background: SWATCH[b] }} />
                  {BOUNDARY_LABEL[b]}
                </span>
                <span className="mt-1 text-[16px] leading-snug text-ink-secondary">{BOUNDARY_HELP[b]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        )}
      </form>

      <section aria-labelledby={`${uid}-res`} className="card-pop glow relative p-6 pt-8 md:p-8 md:pt-9 lg:sticky lg:top-24">
        <h2 id={`${uid}-res`} className="card-label">
          Your estimate
        </h2>
        <div aria-live="polite" aria-atomic="true">
          {result ? (
            <>
              <ResultFigure label="Per year" r={result.annual} primary rangeOnly={rangeOnly} />
              <ResultFigure label="Per month" r={result.monthly} rangeOnly={rangeOnly} />
              <ResultFigure label="Per day" r={result.daily} rangeOnly={rangeOnly} />
              {result.annual.central > 0 && (
                <div className="border-t border-border pt-4">
                  <p className="label-mono text-ink-muted">{rangeOnly ? "The middle of that range is about" : "A year of this is about"}</p>
                  <ul className="mt-2 grid gap-1">
                    {pickComparisons(result.annual.central, data.comparators).map(({ c, n }) => (
                      <li key={c.id}>
                        <span className="font-mono tabular">{countText(n)}</span> {roundSig(n, 2) === 1 ? c.label : c.plural}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[14px] text-ink-muted">
                    By volume only. Household water mostly returns to the sewer for treatment, while these AI figures count water that evaporates.{" "}
                    <Link href="#everyday-water">Why not compare with food or clothes?</Link>
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="py-4">
              <p className="font-mono text-[28px] text-ink-secondary">No published data</p>
              <p className="mt-2">{est.note}</p>
            </div>
          )}
        </div>

        <div className="mt-2 grid gap-3 border-t border-border pt-4">
          <div className="flex flex-wrap gap-1.5">
            <span className="chip whitespace-normal leading-tight">
              <span aria-hidden className="inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]" style={{ background: SWATCH[choice.boundary] }} />
              Counts {COUNTS[choice.boundary]}
            </span>
            <span className="chip">{BASIS_LABEL[est.basis]}</span>
          </div>
          {est.basis !== "unavailable" && <ConfidenceMeter level={confidenceFor(est.basis)} />}
          <details>
            <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-accent-text">How this was calculated</summary>
            <div className="grid gap-2 text-[16px]">
              <p>{est.note}</p>
              {result && (
                <p className="font-mono text-[14px] text-ink-secondary">
                  {rangeText(result.perPrompt.low, result.perPrompt.high, 2)} per prompt × {prompts} a day × 365 days
                </p>
              )}
              {sourceIds.length > 0 && (
                <ul className="flex flex-wrap gap-1.5" aria-label="Sources">
                  {sourceIds.map((id) => (
                    <li key={id}>
                      <SourceLink className="chip" id={id} />
                    </li>
                  ))}
                </ul>
              )}
              <p>
                <Link href="/research/method/">Full method and assumptions</Link>
              </p>
            </div>
          </details>
          <p className="text-[14px] text-ink-muted">An estimate, not a measurement. Real use varies with data-centre location, season, model version and hardware.</p>
          <Link href="/optimize/" className="btn btn-primary">
            See what would reduce it
          </Link>
        </div>
      </section>
    </div>
  );
}
