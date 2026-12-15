"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { CalculatorData, CalcBoundary, ProfileId } from "@/lib/calculator-types";
import { CALC_BOUNDARIES } from "@/lib/calculator-types";
import { BOUNDARY_LABEL } from "@/components/Evidence";
import { annualOutcome, reduction, type SwitchSaving } from "@/lib/optimize";
import { coach, TASKS, type LongReplies, type Suggestion, type Task } from "@/lib/coach";
import { loadUsage, saveUsage } from "@/lib/usage-store";
import { rangeText, roundSig, volumeText } from "@/lib/format";

export interface OptimizerProps {
  data: CalculatorData;
  sw: SwitchSaving & { reasoningWh: number; standardWh: [number, number]; smallReasoningWh: number };
  /** figure ID → source ID, for the coach's evidence links. */
  figureSource: Record<string, string>;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const pctRange = (lo: number, hi: number) => (Math.round(lo * 100) === Math.round(hi * 100) ? pct(lo) : `${Math.round(lo * 100)}–${pct(hi)}`);
const INTENT_KEY = "aiwg.intentions.v1";

function Slider({ id, label, help, value, max, onChange }: { id: string; label: string; help: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="font-bold">{label}</label>
        <output htmlFor={id} className="font-mono text-[20px] tabular">{pct(value)}</output>
      </div>
      <p id={`${id}-h`} className="mt-1 text-[16px] text-ink-secondary">{help}</p>
      <input
        id={id}
        type="range"
        min={0}
        max={max * 100}
        step={5}
        value={Math.round(value * 100)}
        aria-describedby={`${id}-h`}
        aria-valuetext={pct(value)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="mt-2 h-11 w-full accent-[var(--primary)]"
      />
    </div>
  );
}

export function Optimizer({ data, sw, figureSource }: OptimizerProps) {
  const uid = useId();
  const [providerId, setProviderId] = useState(data.providers[0]!.id);
  const [prompts, setPrompts] = useState(20);
  const [profile, setProfile] = useState<ProfileId>("everyday");
  const [boundary, setBoundary] = useState<CalcBoundary>("on-site");
  const [regenShare, setRegen] = useState(0.1);
  const [repeatShare, setRepeat] = useState(0.1);
  const [reasoningShare, setReasoning] = useState(0);
  const [tasks, setTasks] = useState<Task[]>(["writing", "questions"]);
  const [longReplies, setLong] = useState<LongReplies>("sometimes");
  const [needsTopModel, setNeedsTop] = useState(false);
  const [intent, setIntent] = useState<string[]>([]);

  const restored = useRef(false);
  useEffect(() => {
    const u = loadUsage();
    if (u.providerId && data.providers.some((p) => p.id === u.providerId)) setProviderId(u.providerId);
    if (u.prompts !== undefined) setPrompts(u.prompts);
    if (u.profile) setProfile(u.profile);
    if (u.boundary) setBoundary(u.boundary);
    try {
      const i = JSON.parse(localStorage.getItem(INTENT_KEY) ?? "[]");
      if (Array.isArray(i)) setIntent(i.filter((x): x is string => typeof x === "string"));
    } catch {}
    restored.current = true;
  }, [data.providers]);
  useEffect(() => {
    if (restored.current) saveUsage({ providerId, prompts, profile, boundary });
  }, [providerId, prompts, profile, boundary]);

  const provider = data.providers.find((p) => p.id === providerId)!;
  const est = provider.estimates[profile][boundary];
  const habits = { regenShare, repeatShare, reasoningShare };
  const red = reduction(habits, sw);
  const outcome = est.ml ? annualOutcome(est.ml, prompts, habits, sw) : null;
  const rangeOnly = est.basis === "studies";

  const suggestions = useMemo(
    () => coach({ ...habits, promptsPerDay: prompts, tasks, longReplies, needsTopModel, heavyJobs: profile === "mixed" }, sw),
    [regenShare, repeatShare, reasoningShare, prompts, tasks, longReplies, needsTopModel, profile, sw],
  );

  const toggleIntent = (id: string) =>
    setIntent((cur) => {
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      try {
        localStorage.setItem(INTENT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

  const select = "h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-[17px] text-ink";
  const afterLow = 1 - red.high; // share of today's footprint left, best case
  const afterHigh = 1 - red.low;

  return (
    <div className="grid gap-12 pb-16 lg:pb-0">
      <div className="grid gap-8 lg:grid-cols-[1fr_440px] lg:items-start">
        <form className="grid gap-10" onSubmit={(e) => e.preventDefault()}>
          <fieldset>
            <legend className="heading-3">1 · Your use today</legend>
            <p className="mt-1 text-[16px] text-ink-secondary">
              Filled in from the <Link href="/calculate/">calculator</Link> if you used it on this device.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-[16px] font-bold">
                AI you mostly use
                <select className={select} value={providerId} onChange={(e) => setProviderId(e.target.value)}>
                  {data.providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-[16px] font-bold">
                Prompts a day
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={1000}
                  value={prompts}
                  onChange={(e) => setPrompts(Math.max(0, Math.min(1000, Math.round(Number(e.target.value) || 0))))}
                  className={`${select} font-mono tabular`}
                />
              </label>
              <label className="grid gap-1 text-[16px] font-bold">
                Kind of use
                <select className={select} value={profile} onChange={(e) => setProfile(e.target.value as ProfileId)}>
                  {data.profiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-[16px] font-bold">
                Water counted
                <select className={select} value={boundary} onChange={(e) => setBoundary(e.target.value as CalcBoundary)}>
                  {CALC_BOUNDARIES.map((b) => <option key={b} value={b}>{BOUNDARY_LABEL[b]}</option>)}
                </select>
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend className="heading-3">2 · Your habits</legend>
            <p className="mt-1 text-[16px] text-ink-secondary">Rough guesses are fine. Move a slider to see what changing that habit would do.</p>
            <div className="mt-6 grid gap-6">
            <Slider id={`${uid}-regen`} label="Regenerations you could avoid" help="Share of your prompts that are “try again” requests." value={regenShare} max={0.5} onChange={setRegen} />
            <Slider id={`${uid}-repeat`} label="Questions you ask again" help="Share of prompts asking for something you already had an answer to." value={repeatShare} max={0.5} onChange={setRepeat} />
            <Slider
              id={`${uid}-reason`}
              label="Simple tasks sent to a reasoning model"
              help="Share of your other prompts that go to a full-size reasoning model (such as o3) when a standard model would do."
              value={reasoningShare}
              max={1}
              onChange={setReasoning}
            />
            <fieldset>
              <legend className="font-bold">What you use AI for</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {TASKS.map((t) => (
                  <label key={t.id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border-strong px-3 text-[16px] has-[:checked]:border-primary has-[:checked]:bg-surface-tint">
                    <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={tasks.includes(t.id)} onChange={() => setTasks((c) => (c.includes(t.id) ? c.filter((x) => x !== t.id) : [...c, t.id]))} />
                    {t.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="font-bold">Do you get longer answers than you need?</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {(["often", "sometimes", "rarely"] as const).map((v) => (
                  <label key={v} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-border-strong px-3 text-[16px] capitalize has-[:checked]:border-primary has-[:checked]:bg-surface-tint">
                    <input type="radio" name={`${uid}-long`} className="h-4 w-4 accent-[var(--primary)]" checked={longReplies === v} onChange={() => setLong(v)} />
                    {v}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="inline-flex min-h-11 cursor-pointer items-start gap-3 text-[16px]">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--primary)]" checked={needsTopModel} onChange={(e) => setNeedsTop(e.target.checked)} />
              <span>Some of my work really does need the most capable model</span>
            </label>
            </div>
          </fieldset>
        </form>

        <div aria-hidden className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-4 border-t border-border bg-surface-raised px-4 py-3 shadow-[0_-4px_16px_rgba(15,42,68,0.08)] lg:hidden">
          <span className="text-[16px]">
            Estimated reduction <span className="font-mono text-[20px] font-bold tabular">{pctRange(red.low, red.high)}</span>
          </span>
          <a href="#optimizer-result" tabIndex={-1} className="text-[16px] font-bold">Details</a>
        </div>
        <section id="optimizer-result" aria-labelledby={`${uid}-res`} className="scroll-mt-24 rounded-xl border border-border bg-surface-raised p-5 md:p-6 lg:sticky lg:top-6">
          <h2 id={`${uid}-res`} className="heading-4 text-ink-secondary">If you made these changes</h2>
          <div aria-live="polite" aria-atomic="true">
            <p className="label-mono mt-4 text-ink-muted">Estimated reduction</p>
            <p className="mt-1 font-mono text-[44px] leading-none tabular">{pctRange(red.low, red.high)}</p>

            <div className="mt-6 grid gap-3" role="img" aria-label={`Before and after. Now: 100%. After changes: ${pctRange(afterLow, afterHigh)} of today's footprint.`}>
              <div>
                <div className="flex justify-between text-[16px]"><span>Now</span><span className="font-mono tabular">100%</span></div>
                <div className="mt-1 h-5 w-full rounded-[4px] bg-[var(--chart-1)]" />
              </div>
              <div>
                <div className="flex justify-between text-[16px]"><span>After changes</span><span className="font-mono tabular">{pctRange(afterLow, afterHigh)}</span></div>
                <div className="relative mt-1 h-5 w-full rounded-[4px] bg-surface-alt">
                  <div className="absolute inset-y-0 left-0 rounded-[4px] bg-[var(--chart-1)]" style={{ width: `${afterLow * 100}%` }} />
                  {afterHigh > afterLow && (
                    <div className="absolute inset-y-0 rounded-r-[4px] border-2 border-l-0 border-[var(--chart-1)] bg-[var(--chart-band)]" style={{ left: `${afterLow * 100}%`, width: `${(afterHigh - afterLow) * 100}%` }} />
                  )}
                </div>
              </div>
              {afterHigh > afterLow && <p className="text-[14px] text-ink-muted">The shaded part is uncertainty in how much a model switch saves.</p>}
            </div>

            <div className="mt-6 border-t border-border pt-4">
              {outcome ? (
                <dl className="grid gap-3">
                  <div>
                    <dt className="label-mono text-ink-muted">Your estimate now, per year</dt>
                    <dd className="m-0 font-mono text-[22px] tabular">
                      {rangeOnly || roundSig(outcome.current.low) !== roundSig(outcome.current.high)
                        ? rangeText(outcome.current.low, outcome.current.high)
                        : volumeText(outcome.current.central)}
                    </dd>
                  </div>
                  <div>
                    <dt className="label-mono text-ink-muted">Estimated savings, per year</dt>
                    <dd className="m-0 font-mono text-[22px] tabular">
                      {roundSig(outcome.saved.low) === roundSig(outcome.saved.high) ? volumeText(outcome.saved.low) : rangeText(outcome.saved.low, outcome.saved.high)}
                    </dd>
                  </div>
                </dl>
              ) : (
                <p className="text-[16px]">
                  There is no published figure for {provider.name} at the “{BOUNDARY_LABEL[boundary]}” boundary, so we can’t put litres on this. The
                  percentage still applies to whatever the real figure is.
                </p>
              )}
              <p className="mt-4 text-[14px] text-ink-muted">
                Estimates, not verified savings. They assume each avoided prompt saves an average prompt’s water and that water rises in proportion to energy.{" "}
                <Link href="#how">How this works</Link>
              </p>
            </div>
          </div>
        </section>
      </div>

      <section aria-labelledby={`${uid}-coach`}>
        <p className="label-mono text-ink-muted">3 · Your coach</p>
        <h2 id={`${uid}-coach`} className="heading-2 mt-2">Suggestions, most useful first</h2>
        <p className="measure mt-3 text-ink-secondary">
          Ranked by estimated saving, how easy each is, and how little it gets in the way of your work. These follow fixed rules; no AI model reads your
          answers, and nothing leaves your browser.
        </p>
        {suggestions.length === 0 ? (
          <p className="mt-6 rounded-xl border border-border bg-surface-alt p-5">
            Based on your answers there is little to change. Keep using AI where it genuinely helps you.
          </p>
        ) : (
          <ol className="mt-6 grid gap-4">
            {suggestions.map((s, i) => <SuggestionCard key={s.id} s={s} rank={i + 1} figureSource={figureSource} tried={intent.includes(s.id)} onToggle={() => toggleIntent(s.id)} />)}
          </ol>
        )}
        <p className="measure mt-6 text-[16px] text-ink-secondary">
          Not on this list: stop using AI. For a typical prompt the water is small, and AI that saves you real time can be worth it.{" "}
          <Link href="/fact-check/#negligible">What the evidence says about “small”</Link>
        </p>
      </section>

      <section id="how" aria-labelledby={`${uid}-how`} className="scroll-mt-24 rounded-xl border border-border bg-surface-alt p-5 md:p-7">
        <h2 id={`${uid}-how`} className="heading-3">How the optimizer works</h2>
        <ul className="measure mt-3 grid list-disc gap-2 pl-5 text-ink-secondary">
          <li>
            <strong className="text-ink">Avoided prompts</strong> (regenerations and repeated questions) cut your estimate in proportion. That part is plain
            arithmetic. We cap it at 90%: the aim is efficient use, not no use.
          </li>
          <li>
            <strong className="text-ink">Model choice</strong> uses one study that measured many models the same way (modelled, preprint). A short prompt to
            o3 used about {roundSig(sw.reasoningWh, 2)} Wh; standard models from the same provider used {roundSig(sw.standardWh[0], 2)}–{roundSig(sw.standardWh[1], 2)} Wh.
            So each moved prompt saves {pctRange(sw.low, sw.high)}, assuming water follows energy.{" "}
            <Link href="/research/#JEGHAM-2025">[JEGHAM-2025]</Link>
          </li>
          <li>
            The label alone does not tell you: in the same study o3-mini, a smaller reasoning model, used about {roundSig(sw.smallReasoningWh, 2)} Wh, less than
            some standard models. Full-size reasoning models were the clear outlier.
          </li>
          <li>
            We apply savings to your average prompt. Prompts sent to reasoning models probably use more than average, so the model-switch saving is likely
            understated.
          </li>
          <li><strong className="text-ink">Shorter answers</strong> are suggested but not counted: we have found no published measurement to base a number on.</li>
        </ul>
      </section>
    </div>
  );
}

function SuggestionCard({ s, rank, figureSource, tried, onToggle }: { s: Suggestion; rank: number; figureSource: Record<string, string>; tried: boolean; onToggle: () => void }) {
  const sources = [...new Set([...(s.evidence.sourceIds ?? []), ...(s.evidence.figureIds ?? []).map((f) => figureSource[f]).filter((x): x is string => Boolean(x))])];
  return (
    <li className="grid gap-3 rounded-xl border border-border bg-surface-raised p-5 md:grid-cols-[48px_1fr] md:p-6">
      <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-tint font-mono font-bold text-primary">{rank}</span>
      <div>
        <h3 className="heading-4">{s.title}</h3>
        <p className="mt-2">{s.action}</p>
        <p className="mt-2 text-[16px] text-ink-secondary">{s.why}</p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {s.effect.kind === "quantified" ? (
            <span className="chip">Estimated {pctRange(s.effect.low, s.effect.high)} less</span>
          ) : (
            <span className="chip">Effect not quantified</span>
          )}
          <span className="chip">{s.practicality === "easy" ? "Easy" : "Takes some effort"}</span>
          <span className="chip">{s.disruption === "none" ? "No effect on your work" : s.disruption === "low" ? "Little effect on your work" : "Check the quality still suits you"}</span>
          {sources.map((id) => <Link key={id} className="chip" href={`/research/#${id}`}>[{id}]</Link>)}
        </div>
        {s.effect.kind === "not-quantified" && <p className="mt-2 text-[14px] text-ink-muted">{s.effect.why}</p>}
        <label className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-3 text-[16px]">
          <input type="checkbox" className="h-5 w-5 accent-[var(--primary)]" checked={tried} onChange={onToggle} />
          I’ll try this <span className="text-ink-muted">(saved on this device only)</span>
        </label>
      </div>
    </li>
  );
}
