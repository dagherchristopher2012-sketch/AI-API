"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { VerdictBadge } from "@/components/VerdictBadge";
import type { VerdictT } from "@/data/schema";

export interface TourData {
  question: { title: string; answers: string[] };
  myths: { id: string; claim: string; verdict: VerdictT }[];
  sources: { id: string; cite: string; title: string }[];
  boundaries: { label: string; note: string }[];
}

/**
 * The four tools as a list beside one preview card, after Featurebase's "Customer insights" section captured on
 * 21st.dev (dot list on the left, a framed preview with a blue light edge on the right). Every preview shows real
 * content from the dataset; the previews are pictures of the tools, so they are hidden from screen readers and the
 * list items link to the tools themselves.
 */
export function ToolTour({ data }: { data: TourData }) {
  const uid = useId();
  const [active, setActive] = useState(0);
  const tools = [
    { name: "Work out your water", text: "Your yearly total, with the range when studies disagree.", href: "/calculate/", cta: "Calculate" },
    { name: "Find your one change", text: "Five quick questions, then the habit that saves you the most.", href: "/optimize/", cta: "Reduce" },
    { name: "Check what you read", text: "Common claims, checked against the research, plus a checker for your own.", href: "/fact-check/", cta: "Fact-Check" },
    { name: "See every source", text: "Every number on this site comes from one of these public sources.", href: "/research/", cta: "Sources" },
  ];

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
      <div role="tablist" aria-label="Tools" aria-orientation="vertical" className="grid gap-2">
        {tools.map((t, i) => {
          const on = i === active;
          return (
            <div key={t.href} className="relative">
              <button
                type="button"
                role="tab"
                id={`${uid}-t${i}`}
                aria-selected={on}
                aria-controls={`${uid}-p`}
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const n = (i + (e.key === "ArrowDown" ? 1 : tools.length - 1)) % tools.length;
                    setActive(n);
                    document.getElementById(`${uid}-t${n}`)?.focus();
                  }
                }}
                className="grid w-full grid-cols-[14px_minmax(0,1fr)] gap-x-4 rounded-2xl px-4 py-4 text-left transition-colors hover:bg-surface-alt aria-selected:bg-surface-alt"
              >
                <span
                  aria-hidden
                  className={`mt-1.5 h-2.5 w-2.5 rotate-45 rounded-[2px] border-[1.5px] transition-colors ${on ? "border-accent bg-accent" : "border-border-strong"}`}
                />
                <span className={`text-[18px] font-semibold ${on ? "text-ink" : "text-ink-secondary"}`}>{t.name}</span>
                <span className={`col-start-2 mt-1 text-[15px] leading-relaxed ${on ? "text-ink-secondary" : "text-ink-muted"}`}>{t.text}</span>
              </button>
              {on && (
                <Link className="link-arrow ml-[46px] mt-1" href={t.href}>
                  <span>Open {t.cta}</span>
                  <ArrowRight size={16} aria-hidden />
                </Link>
              )}
            </div>
          );
        })}
      </div>

      <div id={`${uid}-p`} role="tabpanel" aria-labelledby={`${uid}-t${active}`} className="glow-edge">
        <div aria-hidden className="card-pop min-h-[360px] overflow-hidden p-6 md:p-8">
          <div key={active} className="hero-in">
            {active === 0 && <BoundaryPreview items={data.boundaries} />}
            {active === 1 && <QuestionPreview q={data.question} />}
            {active === 2 && <MythPreview myths={data.myths} />}
            {active === 3 && <SourcePreview sources={data.sources} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function BoundaryPreview({ items }: { items: TourData["boundaries"] }) {
  return (
    <div className="grid gap-4">
      <p className="eyebrow">Three ways to count water</p>
      {items.map((b, i) => (
        <div key={b.label} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4 rounded-2xl border border-border p-4">
          <span className="flex gap-1 pt-1">
            {[0, 1, 2].map((k) => (
              <span key={k} className="h-3 w-3 rounded-full" style={{ background: k <= i ? `var(--boundary-${k + 1})` : "var(--surface-tint)" }} />
            ))}
          </span>
          <span>
            <span className="block font-semibold text-ink">{b.label}</span>
            <span className="mt-1 block text-[14px] text-ink-secondary">{b.note}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

function QuestionPreview({ q }: { q: TourData["question"] }) {
  return (
    <div className="grid gap-5">
      <div className="flex items-center gap-3">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-tint">
          <span className="block h-full w-1/5 rounded-full bg-accent" />
        </span>
        <span className="text-[13px] text-ink-muted">Question 1 of 5</span>
      </div>
      <p className="text-[22px] font-semibold leading-snug text-ink">{q.title}</p>
      <div className="grid gap-2.5">
        {q.answers.map((a, i) => (
          <span key={a} className={`rounded-xl border px-4 py-3.5 text-[16px] ${i === 0 ? "border-accent bg-accent-tint font-semibold text-ink" : "border-border text-ink-secondary"}`}>
            {a}
          </span>
        ))}
      </div>
    </div>
  );
}

function MythPreview({ myths }: { myths: TourData["myths"] }) {
  return (
    <div className="grid gap-4">
      <span className="rounded-xl border border-border px-4 py-3.5 text-[16px] text-ink-muted">Type a claim you’ve seen…</span>
      {myths.map((m) => (
        <div key={m.id} className="rounded-2xl border border-border p-4">
          <VerdictBadge verdict={m.verdict} />
          <p className="mt-2 text-[16px] text-ink">“{m.claim}”</p>
        </div>
      ))}
    </div>
  );
}

function SourcePreview({ sources }: { sources: TourData["sources"] }) {
  return (
    <div className="grid gap-4">
      <span className="rounded-xl border border-border px-4 py-3.5 text-[16px] text-ink-muted">Search the sources…</span>
      <ul className="divide-y divide-border rounded-2xl border border-border">
        {sources.map((s) => (
          <li key={s.id} className="px-4 py-3.5">
            <span className="block text-[13px] font-semibold text-accent-text">{s.cite}</span>
            <span className="mt-0.5 line-clamp-2 block text-[15px] text-ink">{s.title}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
