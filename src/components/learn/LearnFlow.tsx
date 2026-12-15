"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { CircleCheck, CircleX, ArrowRight } from "lucide-react";
import { assignFirstForm, conceptChanges, DONT_KNOW, optionOrder, otherForm, scoreOf, type Form } from "@/lib/quiz";
import { ScrollRegion } from "@/components/ScrollRegion";
import { API_URL } from "@/lib/api";

export interface QuestionView {
  id: string;
  concept: string;
  form: Form;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
  sourceIds: string[];
}
export interface LessonView {
  concept: string;
  title: string;
  body: string[];
  keyFigure?: { valueText: string; label: string; sourceId: string };
  link?: { href: string; label: string };
}

type Stage = "intro" | "pre" | "lessons" | "post" | "results";
interface Saved {
  firstForm: Form;
  stage: Stage;
  skippedPre: boolean;
  pre: Record<string, number>;
  post: Record<string, number>;
  /** True once this attempt's anonymous results were shared (so they are not counted twice). */
  shared?: boolean;
}
const KEY = "aiwg.learn.v1";
const STEPS: { stage: Stage; label: string }[] = [
  { stage: "pre", label: "Quick quiz" },
  { stage: "lessons", label: "Learn" },
  { stage: "post", label: "Quiz again" },
  { stage: "results", label: "Your results" },
];

function fresh(): Saved {
  return { firstForm: assignFirstForm(), stage: "intro", skippedPre: false, pre: {}, post: {} };
}

export function LearnFlow({ questions, lessons }: { questions: QuestionView[]; lessons: LessonView[] }) {
  const [s, setS] = useState<Saved | null>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      const v = raw ? (JSON.parse(raw) as Saved) : null;
      setS(v && (v.firstForm === "A" || v.firstForm === "B") && v.stage ? v : fresh());
    } catch {
      setS(fresh());
    }
  }, []);

  const update = (patch: Partial<Saved>, scroll = true) =>
    setS((cur) => {
      const next = { ...(cur ?? fresh()), ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      if (scroll) requestAnimationFrame(() => top.current?.focus());
      return next;
    });

  if (!s) return <div className="min-h-[400px]" aria-busy="true" />;

  const preItems = questions.filter((q) => q.form === s.firstForm);
  const postItems = questions.filter((q) => q.form === otherForm(s.firstForm));
  const stepIndex = STEPS.findIndex((x) => x.stage === s.stage);

  return (
    <div>
      {s.stage !== "intro" && (
        <ol className="mb-8 flex flex-wrap gap-x-6 gap-y-2" aria-label="Progress">
          {STEPS.map((st, i) => (
            <li key={st.stage} aria-current={i === stepIndex ? "step" : undefined} className={`label-mono ${i === stepIndex ? "text-primary" : i < stepIndex ? "text-ink-secondary" : "text-ink-muted"}`}>
              {i + 1} · {st.label}
              {i < stepIndex && <span className="sr-only"> (done)</span>}
            </li>
          ))}
        </ol>
      )}
      <div ref={top} tabIndex={-1} className="outline-none">
        {s.stage === "intro" && (
          <div className="max-w-[720px]">
            <h2 className="heading-2">Five minutes, seven ideas</h2>
            <p className="mt-3 text-ink-secondary">
              Take a short quiz, read seven quick lessons, then take a matched quiz to see what changed. No account, and your answers stay on this device.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary" onClick={() => update({ stage: "pre" })}>
                Start the quiz <ArrowRight size={20} aria-hidden />
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => update({ stage: "lessons", skippedPre: true })}>
                Just read the lessons
              </button>
            </div>
          </div>
        )}

        {s.stage === "pre" && (
          <QuizRunner
            key="pre"
            title="Before you start: what do you think?"
            intro="Answer as best you can. “I don't know” is a good answer. You'll see the explanations after the lessons."
            items={preItems}
            answers={s.pre}
            feedback={false}
            onAnswer={(id, v) => update({ pre: { ...s.pre, [id]: v } }, false)}
            onDone={() => update({ stage: "lessons" })}
            doneLabel="On to the lessons"
          />
        )}

        {s.stage === "lessons" && (
          <div>
            <h2 className="heading-2">Seven ideas that make AI water figures make sense</h2>
            <ol className="mt-6 grid gap-5">
              {lessons.map((l, i) => (
                <li key={l.concept} className="grid gap-4 rounded-xl border border-border bg-surface-raised p-5 md:grid-cols-[1fr_240px] md:p-7">
                  <div className="measure">
                    <p className="label-mono text-ink-muted">Idea {i + 1}</p>
                    <h3 className="heading-3 mt-1">{l.title}</h3>
                    {l.body.map((p) => <p key={p} className="mt-3 text-ink-secondary">{p}</p>)}
                    {l.link && (
                      <p className="mt-3">
                        <Link href={l.link.href}>{l.link.label}</Link>
                      </p>
                    )}
                  </div>
                  {l.keyFigure && (
                    <figure className="m-0 self-start rounded-lg bg-surface-alt p-4">
                      <p className="font-mono text-[28px] leading-tight tabular">{l.keyFigure.valueText}</p>
                      <figcaption className="mt-2 text-[15px] text-ink-secondary">{l.keyFigure.label}</figcaption>
                      <Link className="chip mt-3" href={`/research/#${l.keyFigure.sourceId}`}>[{l.keyFigure.sourceId}]</Link>
                    </figure>
                  )}
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button type="button" className="btn btn-primary" onClick={() => update({ stage: "post" })}>
                {s.skippedPre ? "Test yourself" : "Take the matched quiz"} <ArrowRight size={20} aria-hidden />
              </button>
              {!s.skippedPre && <span className="text-[16px] text-ink-secondary">Different questions on the same seven ideas.</span>}
            </div>
          </div>
        )}

        {s.stage === "post" && (
          <QuizRunner
            key="post"
            title={s.skippedPre ? "Test yourself" : "Now, the matched quiz"}
            intro="Each answer is explained as you go."
            items={postItems}
            answers={s.post}
            feedback
            onAnswer={(id, v) => update({ post: { ...s.post, [id]: v } }, false)}
            onDone={() => update({ stage: "results" })}
            doneLabel="See your results"
          />
        )}

        {s.stage === "results" && (
          <Results
            pre={s.skippedPre ? null : { items: preItems, answers: s.pre }}
            post={{ items: postItems, answers: s.post }}
            lessons={lessons}
            firstForm={s.firstForm}
            shared={!!s.shared}
            onShared={() => update({ shared: true }, false)}
            onRestart={() => {
              const next = fresh();
              next.stage = "pre";
              update(next);
            }}
          />
        )}
      </div>
    </div>
  );
}

function QuizRunner({
  title,
  intro,
  items,
  answers,
  feedback,
  onAnswer,
  onDone,
  doneLabel,
}: {
  title: string;
  intro: string;
  items: QuestionView[];
  answers: Record<string, number>;
  feedback: boolean;
  onAnswer: (id: string, v: number) => void;
  onDone: () => void;
  doneLabel: string;
}) {
  const uid = useId();
  const firstOpen = Math.max(0, items.findIndex((q) => answers[q.id] === undefined));
  const [i, setI] = useState(items.every((q) => answers[q.id] !== undefined) ? items.length - 1 : firstOpen);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const qRef = useRef<HTMLHeadingElement>(null);
  const q = items[i]!;
  const order = optionOrder(q.id, q.options.length);
  const last = i === items.length - 1;

  const go = () => {
    if (last) return onDone();
    setI(i + 1);
    setChoice(null);
    setChecked(false);
    requestAnimationFrame(() => qRef.current?.focus());
  };
  const submit = () => {
    if (choice === null) return;
    onAnswer(q.id, choice);
    if (feedback && !checked) setChecked(true);
    else go();
  };
  const correct = choice === q.answer;

  return (
    <div className="max-w-[760px]">
      <h2 className="heading-2">{title}</h2>
      <p className="mt-2 text-ink-secondary">{intro}</p>
      <p className="label-mono mt-6 text-ink-muted" aria-live="polite">
        Question {i + 1} of {items.length}
      </p>
      <div className="mt-2 h-1.5 w-full rounded-full bg-surface-alt" aria-hidden>
        <div className="h-full rounded-full bg-primary" style={{ width: `${(i / items.length) * 100}%` }} />
      </div>
      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset disabled={checked}>
          <legend>
            <h3 ref={qRef} tabIndex={-1} className="heading-3 outline-none">{q.question}</h3>
          </legend>
          <div className="mt-4 grid gap-2">
            {[...order, DONT_KNOW].map((o) => {
              const isAnswer = o === q.answer;
              const mark = checked && (isAnswer ? "correct" : o === choice ? "wrong" : null);
              return (
                <label
                  key={o}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 has-[:checked]:border-2 has-[:checked]:border-primary has-[:checked]:bg-surface-tint has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${mark === "correct" ? "border-2 border-[var(--verdict-supported)]" : "border-border-strong"} ${o === DONT_KNOW ? "text-ink-secondary" : ""}`}
                >
                  <input type="radio" name={`${uid}-q`} className="h-5 w-5 accent-[var(--primary)]" checked={choice === o} onChange={() => setChoice(o)} />
                  <span className="flex-1">{o === DONT_KNOW ? "I don't know" : q.options[o]}</span>
                  {mark === "correct" && (
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--verdict-supported)]">
                      <CircleCheck size={20} aria-hidden /> Correct answer
                    </span>
                  )}
                  {mark === "wrong" && (
                    <span className="inline-flex items-center gap-1 font-bold text-[var(--verdict-unsupported)]">
                      <CircleX size={20} aria-hidden /> Your answer
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
        <div aria-live="polite">
          {checked && (
            <div className="mt-5 rounded-lg bg-surface-alt p-4">
              <p className="font-bold">{correct ? "Right." : choice === DONT_KNOW ? "Here's the answer." : "Not quite."}</p>
              <p className="mt-1 text-ink-secondary">{q.explanation}</p>
              {q.sourceIds.length > 0 && (
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {q.sourceIds.map((id) => <Link key={id} className="chip" href={`/research/#${id}`}>[{id}]</Link>)}
                </p>
              )}
            </div>
          )}
        </div>
        <button type="submit" className="btn btn-primary mt-6" disabled={choice === null} aria-disabled={choice === null}>
          {feedback && !checked ? "Check" : last ? doneLabel : "Next question"}
        </button>
      </form>
    </div>
  );
}

function Results({
  pre,
  post,
  lessons,
  firstForm,
  shared,
  onShared,
  onRestart,
}: {
  pre: { items: QuestionView[]; answers: Record<string, number> } | null;
  post: { items: QuestionView[]; answers: Record<string, number> };
  lessons: LessonView[];
  firstForm: Form;
  shared: boolean;
  onShared: () => void;
  onRestart: () => void;
}) {
  const n = post.items.length;
  const after = scoreOf(post.items, post.answers);
  const before = pre ? scoreOf(pre.items, pre.answers) : null;
  const changes = pre ? conceptChanges(pre.items, post.items, pre.answers, post.answers) : null;
  const title = (c: string) => lessons.find((l) => l.concept === c)?.title ?? c;
  const CHANGE_TEXT = { learned: "Learned", kept: "Already knew", slipped: "Slipped", "still-learning": "Still learning" } as const;

  return (
    <div>
      <h2 className="heading-2">Your results</h2>
      <div className="mt-6 flex flex-wrap gap-8">
        {before !== null && (
          <div>
            <p className="label-mono text-ink-muted">Before</p>
            <p className="font-mono text-[44px] leading-none tabular">{before}<span className="text-[24px] text-ink-secondary">/{n}</span></p>
          </div>
        )}
        <div>
          <p className="label-mono text-ink-muted">{before !== null ? "After" : "Score"}</p>
          <p className="font-mono text-[44px] leading-none tabular">{after}<span className="text-[24px] text-ink-secondary">/{n}</span></p>
        </div>
      </div>
      {before !== null && (
        <p className="measure mt-4 text-ink-secondary">
          {after > before
            ? `You got ${after - before} more right after the lessons.`
            : after === before
              ? "Same score before and after."
              : "You scored lower the second time. The two quizzes ask different questions, so that can happen."}{" "}
          Your two quizzes used different questions on the same ideas, and which one came first was random, so a change isn't just from seeing the same
          questions twice. It can't rule out everything, such as being more careful the second time.
        </p>
      )}

      {changes && (
        <ScrollRegion label="Results by idea" className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left">
            <caption className="sr-only">Results by idea</caption>
            <thead>
              <tr className="border-b border-border">
                {["Idea", "Before", "After", ""].map((h, i) => <th key={i} scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {changes.map((c) => (
                <tr key={c.concept} className="border-b border-border">
                  <th scope="row" className="py-3 pr-3 font-bold">{title(c.concept)}</th>
                  <td className="py-3 pr-3"><Mark ok={c.before} /></td>
                  <td className="py-3 pr-3"><Mark ok={c.after} /></td>
                  <td className="py-3 text-ink-secondary">{CHANGE_TEXT[c.change]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      )}

      {changes && API_URL && <ShareResults firstForm={firstForm} changes={changes} shared={shared} onShared={onShared} />}

      <details className="mt-8">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-primary">Review every answer</summary>
        <ol className="mt-4 grid gap-4">
          {[...(pre?.items ?? []).map((q) => ({ q, a: pre!.answers[q.id] })), ...post.items.map((q) => ({ q, a: post.answers[q.id] }))].map(({ q, a }) => (
            <li key={q.id} className="rounded-lg border border-border p-4">
              <p className="font-bold">{q.question}</p>
              <p className="mt-2 text-[16px]">
                <Mark ok={a === q.answer} /> You answered: {a === undefined ? "nothing" : a === DONT_KNOW ? "I don't know" : q.options[a]}
              </p>
              {a !== q.answer && <p className="mt-1 text-[16px]">Answer: {q.options[q.answer]}</p>}
              <p className="mt-2 text-[16px] text-ink-secondary">{q.explanation}</p>
            </li>
          ))}
        </ol>
      </details>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/optimize/" className="btn btn-primary">Put it into practice</Link>
        <button type="button" className="btn btn-secondary" onClick={onRestart}>Start again</button>
      </div>
      <p className="mt-4 text-[14px] text-ink-muted">
        Your answers are kept only in this browser{API_URL ? " unless you choose to share them anonymously" : ""}. Starting again clears them.
      </p>
    </div>
  );
}

function Mark({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-[var(--verdict-supported)]"><CircleCheck size={18} aria-hidden /> <span className="text-ink">Right</span></span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[var(--verdict-unsupported)]"><CircleX size={18} aria-hidden /> <span className="text-ink">Not yet</span></span>
  );
}

/**
 * Opt-in: adds this attempt's right/wrong per idea (before and after) to anonymous site-wide totals.
 * Nothing identifies the person: no answers, no ID, no time; the server keeps only running counts.
 */
function ShareResults({
  firstForm,
  changes,
  shared,
  onShared,
}: {
  firstForm: Form;
  changes: { concept: string; before: boolean; after: boolean }[];
  shared: boolean;
  onShared: () => void;
}) {
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  async function send() {
    setState("sending");
    try {
      const res = await fetch(`${API_URL}/api/learn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firstForm, results: changes.map(({ concept, before, after }) => ({ concept, before, after })) }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(String(res.status));
      onShared();
      setState("idle");
    } catch {
      setState("error");
    }
  }
  return (
    <div className="mt-8 rounded-lg border border-border bg-surface-alt p-5" aria-live="polite">
      <h3 className="font-bold">Help us measure whether the lessons work</h3>
      {shared ? (
        <p className="mt-2">Thank you. Your anonymous results have been added to the totals.</p>
      ) : (
        <>
          <p className="mt-2 text-[16px] text-ink-secondary">
            Share only which ideas you got right before and after. No answers, name, account or device ID are sent, and the server keeps only running
            totals. Totals are shown on this page once at least 30 people have shared.
          </p>
          <button type="button" className="btn btn-secondary mt-4" onClick={send} disabled={state === "sending"}>
            {state === "sending" ? "Sharing…" : "Share my anonymous results"}
          </button>
          {state === "error" && <p role="alert" className="mt-3">That didn't work. Your results are still here; you can try again later.</p>}
        </>
      )}
    </div>
  );
}
