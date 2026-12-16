import Link from "next/link";
import { ArrowRight, Check, Compass, FlaskConical, ShieldCheck, X } from "lucide-react";
import { getFigure, getSource, myths, sources } from "@/data";
import { getCalculatorData } from "@/data/calculator";
import { figureValueText, shortCite } from "@/lib/format";
import { HomeHero } from "@/components/home/HomeHero";
import { ToolTour, type TourData } from "@/components/home/ToolTour";
import { QUESTIONS } from "@/lib/reduce-questions";
import { BOUNDARY_HELP } from "@/components/Evidence";
import { SourceLink } from "@/components/SourceLink";
import { LightField } from "@/components/ui/light-field";
import { GlowCard } from "@/components/ui/spotlight-card";
import { ImpactCounts } from "@/components/home/ImpactCounts";

const fig = (id: string) => getFigure(id);
const val = (id: string) => figureValueText(fig(id));

/** Section header after Featurebase's (small label, two-tone heading, a link on the right). */
function SectionHead({ id, icon, label, title, quiet, link }: { id: string; icon: React.ReactNode; label: string; title: string; quiet: string; link?: { href: string; text: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div>
        <p className="eyebrow">
          {icon}
          {label}
        </p>
        <h2 id={id} className="two-tone mt-4 text-[clamp(32px,4vw,48px)]">
          {title}
          <span>{quiet}</span>
        </h2>
      </div>
      {link && (
        <Link className="link-arrow" href={link.href}>
          <span>{link.text}</span>
          <ArrowRight size={16} aria-hidden />
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  const perPrompt = [
    { id: "GOOGLE-2025-WATER-MEDIAN", who: "Google, typical Gemini prompt", what: "at the data centre" },
    { id: "OPENAI-2026-ONSITE-MEAN", who: "OpenAI, average ChatGPT query", what: "at the data centre" },
    { id: "LI-2025-GPT3-ONSITE-US", who: "Li et al., GPT-3 request", what: "at the data centre, older hardware" },
  ];

  const q = QUESTIONS[0]!;
  const tour: TourData = {
    question: { title: q.title, answers: q.answers.map((a) => a.label) },
    myths: myths.slice(0, 2).map((m) => ({ id: m.id, claim: m.claim, verdict: m.verdict })),
    sources: ["GOOGLE-2025", "OPENAI-2026", "LI-2025", "MISTRAL-2025"].map((id) => {
      const s = getSource(id);
      return { id, cite: shortCite(s), title: s.title };
    }),
    boundaries: [
      { label: "At the data centre", note: BOUNDARY_HELP["on-site"] },
      { label: "Plus power plants", note: BOUNDARY_HELP["on-site-plus-electricity"] },
      { label: "Plus making the hardware", note: BOUNDARY_HELP.lifecycle },
    ],
  };

  return (
    <>
      <HomeHero data={getCalculatorData()} />

      <section aria-labelledby="evidence-h" className="container-page py-24 md:py-32">
        <SectionHead
          id="evidence-h"
          icon={<FlaskConical aria-hidden />}
          label="The evidence"
          title="Small per prompt,"
          quiet="and it adds up."
          link={{ href: "/calculate/#compare", text: "Why the numbers differ" }}
        />
        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          <GlowCard as="article" className="p-6 md:p-8 lg:col-span-2 lg:row-span-2">
            <h3 className="heading-3">Less than you think</h3>
            <p className="mt-2 max-w-[56ch] text-ink-secondary">
              Recent measurements put a typical prompt under a millilitre of water at the data centre. Older estimates that
              also counted power plants were higher.
            </p>
            <ul className="mt-8 grid gap-3">
              {perPrompt.map((r) => (
                <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 rounded-2xl bg-surface-alt px-5 py-4">
                  <span className="font-semibold text-ink">{r.who}</span>
                  <span className="num row-span-2 text-[clamp(24px,2.6vw,32px)] font-bold tracking-tight text-ink">{val(r.id)}</span>
                  <span className="text-[14px] text-ink-muted">
                    {r.what} · <SourceLink id={fig(r.id).sourceId} />
                  </span>
                </li>
              ))}
            </ul>
          </GlowCard>
          <GlowCard as="article" className="flex flex-col p-6 md:p-8">
            <h3 className="heading-3">More than zero</h3>
            <p className="num mt-6 text-[clamp(30px,3vw,40px)] font-bold leading-tight tracking-tight text-ink">{val("LI-2025-GLOBAL-2027")}</p>
            <p className="mt-2 text-ink-secondary">
              Projected water for global AI demand in 2027, from one research group. Water matters most where it is scarce.
            </p>
            <p className="mt-auto pt-6 text-[14px] text-ink-muted">
              <SourceLink id={fig("LI-2025-GLOBAL-2027").sourceId} />
            </p>
          </GlowCard>
          <GlowCard as="article" className="flex flex-col p-6 md:p-8">
            <h3 className="heading-3">Better by design</h3>
            <p className="num mt-6 text-[clamp(30px,3vw,40px)] font-bold leading-tight tracking-tight text-ink">{val("OPENAI-2026-WATER-TREND")} lower</p>
            <p className="mt-2 text-ink-secondary">Average on-site water per ChatGPT query, March to July 2026. Company-reported.</p>
            <p className="mt-auto pt-6 text-[14px] text-ink-muted">
              <SourceLink id={fig("OPENAI-2026-WATER-TREND").sourceId} />
            </p>
          </GlowCard>
        </div>
      </section>

      <section aria-labelledby="tools-h" className="border-y border-border bg-surface-alt/60">
        <div className="container-page py-24 md:py-32">
          <SectionHead id="tools-h" icon={<Compass aria-hidden />} label="What you can do here" title="Four tools," quiet="one honest answer." />
          <div className="mt-14">
            <ToolTour data={tour} />
          </div>
        </div>
      </section>

      <ImpactCounts />

      <section aria-labelledby="promise-h" className="container-page py-24 md:py-32">
        <div className="text-center">
          <p className="eyebrow">
            <ShieldCheck aria-hidden />
            Our promise
          </p>
          <h2 id="promise-h" className="two-tone mx-auto mt-4 max-w-[20ch] text-[clamp(32px,4vw,48px)]">
            Built to be trusted,
            <span>not to sell you anything.</span>
          </h2>
        </div>
        <div className="mx-auto mt-14 grid max-w-[980px] gap-4 md:grid-cols-2">
          <GlowCard className="p-6 md:p-8">
            <h3 className="eyebrow">What we do</h3>
            <ul className="ticks mt-5">
              {[
                `Link every number to one of ${sources.length} public sources`,
                "Show the range when studies disagree",
                "Keep your calculator answers in your browser",
                "Stay free to use",
              ].map((t) => (
                <li key={t}>
                  <Check aria-hidden className="text-[var(--verdict-supported)]" strokeWidth={2.5} />
                  <span className="text-ink">{t}</span>
                </li>
              ))}
            </ul>
          </GlowCard>
          <GlowCard className="p-6 md:p-8">
            <h3 className="eyebrow">What we don’t</h3>
            <ul className="ticks mt-5">
              {[
                "Make up figures for AI systems that haven’t published any",
                "Ask for an account, show ads or track you: our counts are anonymous",
                "Take sides: we show where it’s small and where it matters",
                "Hide where a number came from",
              ].map((t) => (
                <li key={t}>
                  <X aria-hidden className="text-[var(--verdict-unsupported)]" strokeWidth={2.5} />
                  <span className="text-ink">{t}</span>
                </li>
              ))}
            </ul>
          </GlowCard>
        </div>
        <p className="mt-8 text-center text-[15px] text-ink-muted">
          <Link href="/research/method/">How we calculate</Link> · <a href="/data/dataset.json">Download the data</a>
        </p>
      </section>

      <section aria-labelledby="closing-h" className="container-page pb-24 md:pb-32">
        <div className="on-blue grid min-h-[440px] place-items-center rounded-[24px] px-6 py-16 text-center">
          <LightField origin={[-0.2, -0.95]} />
          <div className="veil" />
          <div className="grid max-w-[720px] justify-items-center gap-5">
            <h2 id="closing-h" className="two-tone text-[clamp(32px,4.4vw,56px)]">
              Find your one change.
              <span>It takes five questions.</span>
            </h2>
            <p className="max-w-[52ch] text-[17px] leading-relaxed text-white/85">
              Answer in plain words and we’ll show the habit that saves you the most water, with the source behind it.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              <Link className="pill-white" href="/optimize/">
                Start the questions
              </Link>
              <Link className="pill-glass" href="/fact-check/">
                Check a claim
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
