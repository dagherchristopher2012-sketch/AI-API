import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, FlaskConical, Sprout } from "lucide-react";
import { PageIntro } from "@/components/PageIntro";
import { solutions } from "@/data/explore";
import { getFigure, getSource } from "@/data";
import type { Solution } from "@/data/schema";
import { figureValueText, formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Solutions",
  description: "Practical ways to reduce AI's water footprint for individuals, schools, businesses and AI companies, each marked proven, emerging or theoretical.",
};

const AUDIENCES: { id: Solution["audience"]; label: string; lead: string }[] = [
  { id: "individuals", label: "Individuals", lead: "Habits that cut waste without giving up what AI does for you." },
  { id: "schools", label: "Schools", lead: "AI literacy and classroom practice." },
  { id: "businesses", label: "Businesses", lead: "Buying and deploying AI efficiently." },
  { id: "ai-companies", label: "AI companies", lead: "Infrastructure, cooling, siting and reporting." },
];

const STATUS = {
  proven: { label: "Proven", Icon: CircleCheck, help: "In use, and the effect has been measured." },
  emerging: { label: "Emerging", Icon: Sprout, help: "Starting to be used; effects not yet well measured or independently checked." },
  theoretical: { label: "Theoretical", Icon: FlaskConical, help: "Expected to help, but not yet measured." },
} as const;

function StatusBadge({ status }: { status: Solution["status"] }) {
  const { label, Icon } = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-[15px] font-bold">
      <Icon size={18} strokeWidth={1.75} aria-hidden />
      {label}
    </span>
  );
}

function SolutionCard({ s }: { s: Solution }) {
  return (
    <li id={s.id.toLowerCase()} className="scroll-mt-24 rounded-xl border border-border bg-surface-raised p-5 md:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="heading-3 max-w-[30ch]">{s.title}</h3>
        <StatusBadge status={s.status} />
      </div>
      <p className="measure mt-3">{s.summary}</p>
      <ul className="mt-3 list-disc pl-5 text-ink-secondary">
        {s.actions.map((a) => <li key={a} className="mt-1">{a}</li>)}
      </ul>
      <p className="mt-4 text-[16px] text-ink-secondary">
        <span className="font-bold text-ink">Why “{STATUS[s.status].label.toLowerCase()}”: </span>
        {s.statusReason}
      </p>
      {s.tradeoffs.length > 0 && (
        <div className="mt-3 text-[16px]">
          <p className="font-bold">Trade-offs</p>
          <ul className="mt-1 list-disc pl-5 text-ink-secondary">
            {s.tradeoffs.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      )}
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-primary">
          {s.evidence.length ? `Evidence (${s.evidence.length})` : "Evidence"}
        </summary>
        {s.evidence.length === 0 ? (
          <p className="mt-2 text-[16px] text-ink-secondary">No published measurement yet. That is why this is marked theoretical.</p>
        ) : (
          <ul className="mt-2 grid gap-3">
            {s.evidence.map((e, i) => {
              if ("figureId" in e) {
                const f = getFigure(e.figureId);
                return (
                  <li key={i} className="rounded-lg border border-border bg-surface p-4">
                    <p className="font-mono text-[18px] tabular">{figureValueText(f)}</p>
                    <p className="mt-1 text-[16px] text-ink-secondary">{f.label}. {e.note}</p>
                    <Link className="chip mt-2" href={`/research/#${f.sourceId}`}>[{f.sourceId}]</Link>
                  </li>
                );
              }
              const src = getSource(e.sourceId);
              return (
                <li key={i} className="rounded-lg border border-border bg-surface p-4">
                  <blockquote className="m-0 border-l-2 border-border-strong pl-3 text-[16px]">“{e.quote}”</blockquote>
                  <p className="mt-2 text-[14px] text-ink-muted">
                    {src.organisation ?? src.authors[0]}, {e.location}
                    {src.independence === "company-reported" ? " · company-reported" : ""}
                  </p>
                  {e.note && <p className="mt-1 text-[14px] text-ink-secondary">{e.note}</p>}
                  <Link className="chip mt-2" href={`/research/#${src.id}`}>[{src.id}]</Link>
                </li>
              );
            })}
          </ul>
        )}
      </details>
      {s.link && (
        <p className="mt-2">
          <Link href={s.link.href}>{s.link.label}</Link>
        </p>
      )}
      <p className="mt-3 text-[14px] text-ink-muted">Last checked {formatDate(s.lastVerified)}</p>
    </li>
  );
}

export default function Page() {
  return (
    <>
      <PageIntro
        eyebrow="Solutions"
        title="What actually helps"
        lead="Practical steps for individuals, schools, businesses and AI companies. Each one says how far the evidence goes, and what it trades off."
      />
      <nav aria-label="Audiences" className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
        <ul className="container-page flex gap-1 overflow-x-auto py-2">
          {AUDIENCES.map((a) => (
            <li key={a.id}>
              <a href={`#${a.id}`} className="inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-3 font-bold no-underline hover:bg-surface-alt">
                {a.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <section className="container-page pt-10" aria-labelledby="status-h">
        <h2 id="status-h" className="heading-4">How we label the evidence</h2>
        <dl className="mt-3 grid gap-3 md:grid-cols-3">
          {(Object.keys(STATUS) as Solution["status"][]).map((k) => (
            <div key={k} className="rounded-lg border border-border p-4">
              <dt><StatusBadge status={k} /></dt>
              <dd className="m-0 mt-2 text-[16px] text-ink-secondary">{STATUS[k].help}</dd>
            </div>
          ))}
        </dl>
      </section>
      {AUDIENCES.map((a) => {
        const list = solutions.filter((s) => s.audience === a.id);
        return (
          <section key={a.id} id={a.id} className="container-page scroll-mt-20 pt-14" aria-labelledby={`${a.id}-h`}>
            <h2 id={`${a.id}-h`} className="heading-2">{a.label}</h2>
            <p className="mt-2 text-ink-secondary">{a.lead}</p>
            <ol className="mt-6 grid gap-5">
              {list.map((s) => <SolutionCard key={s.id} s={s} />)}
            </ol>
          </section>
        );
      })}
    </>
  );
}
