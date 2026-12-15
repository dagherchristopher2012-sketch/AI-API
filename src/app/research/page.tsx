import type { Metadata } from "next";
import Link from "next/link";
import { sources, figures, meta } from "@/data";
import { PageIntro } from "@/components/PageIntro";
import { ResearchLibrary } from "@/components/research/ResearchLibrary";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Research library",
  description: "Every source behind every number on this site, with its boundaries, methods and limitations.",
};

const DISTINCTIONS = [
  ["Withdrawal vs consumption", "Withdrawal is water taken from a river, lake or aquifer; much of it is returned. Consumption is the part that is not returned, mostly because it evaporates. Most AI figures here are consumption."],
  ["Direct vs indirect", "Direct (on-site) water is used at the data centre, mostly for cooling. Indirect water is consumed elsewhere: by power plants making the electricity, and in making chips and servers."],
  ["Training vs inference", "Training builds a model once and uses a lot of water in one go. Inference is every answer the model gives afterwards; per answer it is tiny, but it adds up across billions of requests."],
  ["Measured vs modelled", "Measured figures come from metered operations. Modelled figures are calculated from assumptions such as energy per request, cooling efficiency and grid mix."],
  ["Freshwater vs other sources", "Some data centres use recycled, non-potable or sea water. A litre of drinking-quality water in a dry region matters more than a litre of treated wastewater."],
  ["Company-reported vs independent", "Companies know their own operations best but choose what to disclose. Independent researchers can be more neutral but often lack access to real operating data."],
] as const;

export default function ResearchPage() {
  return (
    <>
      <PageIntro
        eyebrow="Research"
        title="Every number, traced to its source"
        lead="This library is the single source of truth for the whole site. The calculator, comparisons and myth checks only use figures recorded here, each with what it measures, how, and its limits."
      >
        <p className="mt-6 text-[16px] text-ink-muted">
          Dataset version <span className="font-mono">{meta.version}</span> · updated {formatDate(meta.updated)} · {sources.length} sources ·{" "}
          {figures.length} figures · next review due {formatDate(meta.nextReviewDue)} ·{" "}
          <a href="/data/dataset.json" download>
            Download the dataset (JSON)
          </a>{" "}
          · <Link href="/research/method/">How the calculator works</Link>
        </p>
      </PageIntro>

      <section className="container-page py-12" aria-labelledby="distinctions">
        <h2 id="distinctions" className="heading-2">
          Six distinctions that explain most disagreements
        </h2>
        <dl className="mt-6 grid gap-x-10 md:grid-cols-2">
          {DISTINCTIONS.map(([term, def]) => (
            <div key={term} className="border-t border-border py-5">
              <dt className="heading-4">{term}</dt>
              <dd className="mt-1 text-ink-secondary">{def}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border-t border-border bg-surface-alt" aria-labelledby="library">
        <div className="container-page py-12">
          <h2 id="library" className="heading-2">
            Sources
          </h2>
          <ResearchLibrary sources={sources} figures={figures} />
        </div>
      </section>
    </>
  );
}
