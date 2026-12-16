"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { SourceLink } from "@/components/SourceLink";
import { WaterRippleButton } from "@/components/ui/waterripplebutton";
import { AiPicker } from "@/components/ui/ai-picker";
import { GlowCard } from "@/components/ui/spotlight-card";
import { sendImpact } from "@/lib/impact";
import type { CalculatorData } from "@/lib/calculator-types";
import { resolveChoice } from "@/lib/calculator-types";
import { point, totals } from "@/lib/calc";
import type { SwitchSaving } from "@/lib/optimize";
import { coach, type Suggestion } from "@/lib/coach";
import { QUESTIONS, type Answers } from "@/lib/reduce-questions";
import { loadUsage, saveUsage } from "@/lib/usage-store";
import { rangeText, roundSig, volumeText } from "@/lib/format";

export interface ReduceFlowProps {
  data: CalculatorData;
  sw: SwitchSaving & { reasoningWh: number; standardWh: [number, number]; smallReasoningWh: number };
  /** figure ID → source ID, for the suggestions' evidence links. */
  figureSource: Record<string, string>;
}

const START: Answers = { regenShare: 0, repeatShare: 0, reasoningShare: 0, longReplies: "rarely", tasks: [], heavyJobs: false };
const STORE = "aiwg.reduce.v1";
const INTENT_KEY = "aiwg.intentions.v1";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const pctRange = (lo: number, hi: number) => (Math.round(lo * 100) === Math.round(hi * 100) ? pct(lo) : `${Math.round(lo * 100)}–${pct(hi)}`);

function combine(picks: number[]): Answers {
  return picks.reduce<Answers>((a, pick, q) => ({ ...a, ...(QUESTIONS[q]?.answers[pick]?.apply ?? {}) }), START);
}

export function ReduceFlow({ data, sw, figureSource }: ReduceFlowProps) {
  const uid = useId();
  const [picks, setPicks] = useState<number[]>([]);
  const [providerId, setProviderId] = useState(data.providers[0]!.id);
  const [prompts, setPrompts] = useState(20);
  const [intent, setIntent] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Start from this device's earlier answers, if any. Nothing leaves the browser.
  useEffect(() => {
    const u = loadUsage();
    if (u.providerId && data.providers.some((p) => p.id === u.providerId)) setProviderId(u.providerId);
    if (u.prompts !== undefined) setPrompts(u.prompts);
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "null");
      if (Array.isArray(saved) && saved.every((n, i) => Number.isInteger(n) && n >= 0 && n < (QUESTIONS[i]?.answers.length ?? 0))) setPicks(saved);
      const i = JSON.parse(localStorage.getItem(INTENT_KEY) ?? "[]");
      if (Array.isArray(i)) setIntent(i.filter((x): x is string => typeof x === "string"));
    } catch {}
    setLoaded(true);
  }, [data.providers]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE, JSON.stringify(picks));
    } catch {}
  }, [picks, loaded]);

  // After each answer, move focus to the new question (or the result) so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [picks.length]);

  const step = picks.length;
  const done = step >= QUESTIONS.length;
  // A short pause before the next question so the water ripple on the pressed answer is seen (none with reduced motion).
  const pending = useRef(false);
  const answer = (i: number) => {
    if (pending.current) return;
    pending.current = true;
    const wait = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 280;
    setTimeout(() => {
      pending.current = false;
      moved.current = true;
      setPicks((p) => [...p, i]);
    }, wait);
  };
  const back = () => {
    moved.current = true;
    setPicks((p) => p.slice(0, -1));
  };
  const restart = () => {
    moved.current = true;
    setPicks([]);
  };

  const toggleIntent = (id: string) =>
    setIntent((cur) => {
      const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      if (!cur.includes(id)) sendImpact({ event: "change", change: id });
      try {
        localStorage.setItem(INTENT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });

  if (!loaded) return <div className="min-h-[420px]" />;

  if (!done) {
    const q = QUESTIONS[step]!;
    return (
      <div className="card-pop glow mx-auto max-w-[760px] p-6 md:p-10">
        <div className="flex items-center justify-between gap-4 text-[16px] text-ink-secondary">
          <span aria-live="polite">
            Question {step + 1} of {QUESTIONS.length}
          </span>
          {step > 0 && (
            <button type="button" className="textbtn" onClick={back}>
              <ArrowLeft size={16} strokeWidth={2} aria-hidden /> Back
            </button>
          )}
        </div>
        <div aria-hidden className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-tint">
          <div className="h-full rounded-full bg-accent transition-[width] duration-300 ease-out" style={{ width: `${(step / QUESTIONS.length) * 100}%` }} />
        </div>

        <fieldset className="mt-10">
          <legend className="contents">
            <h2 ref={headingRef} tabIndex={-1} className="text-[clamp(24px,3vw,34px)] font-semibold leading-tight tracking-[-0.015em] outline-none">
              {q.title}
            </h2>
          </legend>
          {q.hint && <p className="mt-3 max-w-[60ch] text-[18px] text-ink-secondary">{q.hint}</p>}
          <div className="mt-8 grid gap-3">
            {q.answers.map((a, i) => (
              <button
                key={a.label}
                type="button"
                onClick={() => answer(i)}
                className="group flex min-h-[64px] items-center justify-between gap-4 rounded-xl border border-border bg-surface-raised px-5 text-left text-[18px] text-ink transition-colors hover:border-accent hover:bg-accent-tint focus-visible:border-accent focus-visible:bg-accent-tint"
              >
                {a.label}
                <ArrowRight size={20} strokeWidth={2} aria-hidden className="shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-1 group-hover:text-ink" />
              </button>
            ))}
          </div>
        </fieldset>
      </div>
    );
  }

  // The result: one change, with what it could save.
  const a = combine(picks);
  const suggestions = coach({ ...a, promptsPerDay: prompts, needsTopModel: false }, sw);
  const top = suggestions[0];
  const rest = suggestions.slice(1);
  const provider = data.providers.find((p) => p.id === providerId)!;
  const est = provider.estimates[resolveChoice(provider, "everyday", "on-site").profile][resolveChoice(provider, "everyday", "on-site").boundary];
  const annual = est.ml ? totals(est.ml, { promptsPerDay: prompts, lengthFactor: point(1) }).annual : null;

  const saving = (s: Suggestion) => {
    if (s.effect.kind !== "quantified") return null;
    const lo = annual ? annual.low * s.effect.low : 0;
    const hi = annual ? annual.high * s.effect.high : 0;
    const litres = annual ? (roundSig(lo) === roundSig(hi) ? volumeText(lo) : rangeText(lo, hi)) : null;
    return { share: pctRange(s.effect.low, s.effect.high), litres };
  };
  const sourcesOf = (s: Suggestion) => [
    ...new Set([...(s.evidence.sourceIds ?? []), ...(s.evidence.figureIds ?? []).map((f) => figureSource[f]).filter((x): x is string => Boolean(x))]),
  ];

  return (
    <div className="grid gap-4">
      <section aria-labelledby={`${uid}-r`} className="card-pop glow mx-auto w-full max-w-[860px] p-6 md:p-10">
        {top ? (
          <>
            <p className="text-[16px] text-ink-secondary">Your one change</p>
            <h2 id={`${uid}-r`} ref={headingRef} tabIndex={-1} className="mt-2 text-[clamp(32px,4.6vw,56px)] font-medium leading-[1.05] tracking-[-0.02em] outline-none">
              {top.title}
            </h2>
            <p className="mt-5 max-w-[56ch] text-[20px] leading-relaxed">{top.action}</p>

            {(() => {
              const sv = saving(top);
              return sv ? (
                <p className="mt-8 rounded-2xl bg-accent-tint p-5 text-[18px] md:p-6">
                  <span className="t-big num block text-accent-text">{sv.share}</span>
                  <span className="mt-2 block text-ink-secondary">
                    less water from your AI use{sv.litres ? `, about ${sv.litres} a year` : ""}. Based on {prompts} prompts a day with {provider.name}.
                  </span>
                </p>
              ) : (
                <p className="mt-8 rounded-2xl bg-surface-alt p-5 text-[18px] text-ink-secondary">
                  {top.why} {top.effect.kind === "not-quantified" ? top.effect.why : ""}
                </p>
              );
            })()}

            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
              <WaterRippleButton
                size="lg"
                shape="pill"
                aria-pressed={intent.includes(top.id)}
                onClick={() => toggleIntent(top.id)}
              >
                {intent.includes(top.id) ? (
                  <>
                    <Check strokeWidth={2.25} aria-hidden /> I’m doing this
                  </>
                ) : (
                  "I’ll try this"
                )}
              </WaterRippleButton>
              <button type="button" className="textbtn" onClick={restart}>
                Start again
              </button>
            </div>
            {intent.includes(top.id) && (
              <p className="mt-3 text-[16px] text-ink-secondary">
                Saved on this device. We also added one to the anonymous count of people choosing this change: nothing about you is sent.
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-[16px] text-ink-secondary">Your result</p>
            <h2 id={`${uid}-r`} ref={headingRef} tabIndex={-1} className="mt-2 text-[clamp(32px,4.6vw,56px)] font-medium leading-[1.05] tracking-[-0.02em] outline-none">
              You already use AI efficiently.
            </h2>
            <p className="mt-5 max-w-[56ch] text-[20px] leading-relaxed">
              Nothing in your answers wastes prompts. Keep using AI where it genuinely helps you.
            </p>
            <button type="button" className="textbtn mt-6" onClick={restart}>
              Start again
            </button>
          </>
        )}
      </section>

      {top && (
        <section aria-labelledby={`${uid}-why`} className="mx-auto grid w-full max-w-[860px] gap-4 md:grid-cols-2">
          <GlowCard className="p-6">
            <h3 id={`${uid}-why`} className="t-head">Why it helps</h3>
            <p className="mt-4 max-w-[60ch] text-ink-secondary">
              {top.why}{" "}
              {sourcesOf(top).map((id) => (
                <SourceLink key={id} id={id} />
              ))}
            </p>
          </GlowCard>
          {rest.length > 0 && (
            <GlowCard className="p-6">
              <h3 className="t-head">Also worth trying</h3>
              <ul className="mt-2">
                {rest.map((s) => {
                  const sv = saving(s);
                  return (
                    <li key={s.id} className="border-b border-border py-4 last:border-0">
                      <p className="font-semibold">{s.title}</p>
                      <p className="mt-1 text-[16px] text-ink-secondary">
                        {s.action} {sv ? <span className="text-ink">About {sv.share} less.</span> : null}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </GlowCard>
          )}
        </section>
      )}

      <details className="fold glow mx-auto w-full max-w-[860px]">
        <summary>Change your AI or prompts a day</summary>
        <div className="grid gap-6 pb-4 pt-2 sm:grid-cols-2">
          <div className="grid gap-1">
            <span id={`${uid}-ai`} className="text-[14px] text-ink-muted">
              AI you mostly use
            </span>
            <AiPicker
              options={data.providers}
              value={providerId}
              labelledBy={`${uid}-ai`}
              onChange={(id) => {
                setProviderId(id);
                saveUsage({ ...loadUsage(), providerId: id, prompts, profile: loadUsage().profile ?? "everyday", boundary: loadUsage().boundary ?? "on-site" });
              }}
            />
          </div>
          <label className="grid gap-1 text-[14px] text-ink-muted">
            Prompts a day
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={1000}
              value={prompts}
              onChange={(e) => {
                const n = Math.max(0, Math.min(1000, Math.round(Number(e.target.value) || 0)));
                setPrompts(n);
                saveUsage({ ...loadUsage(), providerId, prompts: n, profile: loadUsage().profile ?? "everyday", boundary: loadUsage().boundary ?? "on-site" });
              }}
              className="field num text-[18px] text-ink"
            />
          </label>
        </div>
      </details>

      <details className="fold glow mx-auto w-full max-w-[860px]">
        <summary>How we work this out</summary>
        <ul className="mt-2 grid max-w-[68ch] list-disc gap-2 pb-4 pl-5 text-[16px] text-ink-secondary">
          <li>
            Your answers become rough shares of your prompts: “once or twice” or “sometimes” counts as about 1 in 10, and “until I like it” or “often” as
            about 1 in 4. For thinking modes, “sometimes” counts as 1 in 5 and “most of the time” as half. These are our assumptions, not measurements.
          </li>
          <li>
            Prompts you no longer send cut your water in proportion. That part is plain arithmetic, capped at 90%: the aim is efficient use, not no use.
          </li>
          <li>
            Switching a quick question from a reasoning model to a standard one uses one study that measured many models the same way (modelled, preprint).
            A short prompt to o3 used about {roundSig(sw.reasoningWh, 2)} Wh; standard models from the same provider used{" "}
            {roundSig(sw.standardWh[0], 2)}–{roundSig(sw.standardWh[1], 2)} Wh. So each moved prompt saves {pctRange(sw.low, sw.high)}, assuming water
            follows energy. <SourceLink id="JEGHAM-2025" />
          </li>
          <li>Shorter answers and smaller jobs are suggested but not counted: we have found no published measurement to put a number on them.</li>
          <li>
            The suggestions follow fixed rules. No AI reads your answers, and nothing leaves this device. <Link href="/calculate/">Full estimate</Link>
          </li>
        </ul>
      </details>
    </div>
  );
}
