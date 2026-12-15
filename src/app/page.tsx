import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getFigure, getSource, meta, sources } from "@/data";
import { FigureEvidence } from "@/components/Evidence";
import { GuessFirst } from "@/components/home/GuessFirst";
import type { ChartRow } from "@/components/charts/PerPromptChart";
import { formatDate, volumeText } from "@/lib/format";
import { SITE } from "@/lib/site";

const v = (id: string) => getFigure(id).value!;

function guessRows(): ChartRow[] {
  const li = getFigure("LI-2025-GPT3-LOCATIONS");
  return [
    { id: "o", label: "OpenAI · median query", boundary: "on-site", value: v("OPENAI-2026-ONSITE-MEDIAN"), sourceId: "OPENAI-2026", detail: "On-site water, July 2026." },
    { id: "g", label: "Google · median prompt", boundary: "on-site", value: v("GOOGLE-2025-WATER-MEDIAN"), sourceId: "GOOGLE-2025", detail: "On-site water, May 2025." },
    { id: "o2", label: "OpenAI · average query", boundary: "on-site-plus-electricity", value: v("OPENAI-2026-ONSITE-MEAN") + v("OPENAI-2026-ELECWATER-MEAN"), sourceId: "OPENAI-2026", detail: "On-site plus power-plant water (US sites), our sum of OpenAI's averages." },
    { id: "m", label: "Mistral · 400-token reply", boundary: "lifecycle", value: v("MISTRAL-2025-RESPONSE"), sourceId: "MISTRAL-2025", detail: "Full lifecycle, including manufacturing hardware." },
    { id: "li", label: "Li et al. · GPT-3 (2023)", boundary: "on-site-plus-electricity", low: li.low, high: li.high, sourceId: "LI-2025", detail: "Independent model of an older system across locations." },
  ];
}

function Stat({ figureId, overline, sentence }: { figureId: string; overline: string; sentence: string }) {
  const f = getFigure(figureId);
  const s = getSource(f.sourceId);
  const vol = volumeText(f.value!);
  const [num, unit] = vol.split(" ");
  return (
    <div>
      <p className="label-mono text-ink-muted">{overline}</p>
      <p className="mt-1 font-mono text-[48px] font-medium leading-[1.05] tracking-[-0.02em] tabular">
        {num}
        <span className="ml-1 text-[24px] text-ink-secondary">{unit}</span>
      </p>
      <p className="mt-2 text-[16px] text-ink-secondary">{sentence}</p>
      <div className="mt-3">
        <FigureEvidence figure={f} source={s} />
      </div>
      <p className="mt-2 text-[14px] text-ink-muted">Published {formatDate(s.published)} · last verified {formatDate(s.lastVerified)}</p>
    </div>
  );
}

const STEPS = [
  { n: 1, title: "Guess", body: "Commit to a guess before you see the numbers. It makes the evidence stick.", href: "#guess" },
  { n: 2, title: "Measure", body: "Estimate the water behind your own AI use, with honest ranges.", href: "/calculate/" },
  { n: 3, title: "Question", body: "Check common claims against the research, sources included.", href: "/fact-check/" },
  { n: 4, title: "Improve", body: "Find the habits that cut waste without giving up what AI does for you.", href: "/optimize/" },
];

export default function Home() {
  const li2027 = getFigure("LI-2025-GLOBAL-2027");
  return (
    <>
      <section className="border-b border-border">
        <div className="container-page grid gap-10 py-14 md:py-20 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <div>
            <p className="label-mono text-ink-muted">AI and water, explained with evidence</p>
            <h1 className="mt-4 font-display text-[40px] font-semibold leading-[1.05] tracking-[-0.02em] md:text-[56px]">
              Less than you think.
              <br />
              More than zero.
              <br />
              <span className="text-primary">Better by design.</span>
            </h1>
            <p className="body-l mt-6 measure text-ink-secondary">
              How much water does AI really use? The honest answer is a range, and it depends on what you count. {SITE.name} shows you the evidence, explains
              the disagreements and helps you use AI well.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className="btn btn-primary" href="/calculate/">
                Estimate my footprint <ArrowRight size={20} strokeWidth={1.75} aria-hidden />
              </Link>
              <Link className="btn btn-secondary" href="/research/">
                See the evidence
              </Link>
            </div>
          </div>
          <div className="grid gap-8 border-t border-border pt-8 sm:grid-cols-2 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <Stat figureId="GOOGLE-2025-WATER-MEDIAN" overline="Per typical prompt" sentence="Water Google reports at its data centres for a median Gemini text prompt." />
            <Stat figureId="MISTRAL-2025-RESPONSE" overline="Per 400-token reply" sentence="Mistral's figure counting everything, including making the hardware." />
          </div>
        </div>
      </section>

      <section id="guess" className="container-page scroll-mt-6 py-14">
        <GuessFirst rows={guessRows()} highestMl={v("JEGHAM-2025-DEEPSEEK-LONG-WATER")} />
      </section>

      <section className="border-y border-border bg-surface-alt" aria-labelledby="three">
        <div className="container-page py-14">
          <h2 id="three" className="heading-2 max-w-[24ch]">
            Three things the evidence says
          </h2>
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            <article className="border-t-2 border-boundary-1 pt-5">
              <h3 className="heading-3">Less than you think</h3>
              <p className="mt-2 text-ink-secondary">
                Recent company measurements put on-site water for a typical text prompt well under a millilitre. Many viral figures come from older models, wider
                boundaries or whole conversations.
              </p>
              <p className="mt-3 text-[16px]">
                <Link href="/calculate/#compare">Why the numbers differ</Link>
              </p>
            </article>
            <article className="border-t-2 border-boundary-2 pt-5">
              <h3 className="heading-3">More than zero</h3>
              <p className="mt-2 text-ink-secondary">
                Small amounts add up across billions of requests, and water is local: a litre in a water-stressed region matters more. One independent projection
                puts global AI water consumption at {(li2027.low! / 1e9).toLocaleString("en-GB")}–{(li2027.high! / 1e9).toLocaleString("en-GB")} billion m³ in 2027.
              </p>
              <p className="mt-3 text-[16px]">
                <Link href="/research/#LI-2025">About that projection</Link>
              </p>
            </article>
            <article className="border-t-2 border-boundary-3 pt-5">
              <h3 className="heading-3">Better by design</h3>
              <p className="mt-2 text-ink-secondary">
                Efficiency is improving fast. OpenAI reports a {v("OPENAI-2026-WATER-TREND")}% fall in average on-site water per query in four months; Google a{" "}
                {v("GOOGLE-2025-ENERGY-TREND")}-fold fall in energy per prompt in a year. Both are company-reported. Cooling, siting and habits all matter.
              </p>
              <p className="mt-3 text-[16px]">
                <Link href="/optimize/">What you can do</Link>
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="container-page py-14" aria-labelledby="path">
        <h2 id="path" className="heading-2">
          Four steps, about ten minutes
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n}>
              <Link href={s.href} className="group flex h-full flex-col rounded-lg border border-border bg-surface-raised p-5 text-ink no-underline hover:border-primary hover:bg-surface-tint">
                <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-tint font-display font-semibold text-primary group-hover:bg-surface">
                  {s.n}
                </span>
                <span className="heading-3 mt-4">{s.title}</span>
                <span className="mt-1 text-[16px] text-ink-secondary">{s.body}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page" aria-label="About the evidence">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border p-5 md:p-6">
          <p className="measure text-[16px] text-ink-secondary">
            Every number on this site links to its source. The research library holds {sources.length} sources, each with its boundaries, methods, limitations and
            the date we last checked it. Dataset version <span className="font-mono">{meta.version}</span>.
          </p>
          <Link className="btn btn-secondary" href="/research/">
            Browse the sources
          </Link>
        </div>
      </section>
    </>
  );
}
