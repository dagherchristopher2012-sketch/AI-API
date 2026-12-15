import Link from "next/link";
import { PageIntro } from "./PageIntro";

/** Honest status page for sections that are not built yet. Nothing here pretends to work. */
export function InDevelopment({ eyebrow, title, lead, planned, stage }: { eyebrow: string; title: string; lead: string; planned: string[]; stage: string }) {
  return (
    <>
      <PageIntro eyebrow={eyebrow} title={title} lead={lead} />
      <section className="container-page py-12">
        <div className="max-w-[720px] rounded-xl border border-border bg-surface-alt p-6 md:p-8">
          <p className="label-mono text-ink-muted">Status · not built yet · {stage}</p>
          <h2 className="heading-3 mt-3">What this section will contain</h2>
          <ul className="mt-3 list-disc pl-5">
            {planned.map((p) => <li key={p}>{p}</li>)}
          </ul>
          <p className="mt-6">
            In the meantime, <Link href="/calculate/">estimate your footprint</Link> or <Link href="/research/">browse the sources</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
