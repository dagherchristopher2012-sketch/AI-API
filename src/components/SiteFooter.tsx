import Link from "next/link";
import { NAV, SITE } from "@/lib/site";
import { meta } from "@/data";
import { formatDate } from "@/lib/format";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface-alt">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="measure">
          <p className="font-display text-[19px] font-semibold">{SITE.name}</p>
          <p className="mt-2 text-[16px] text-ink-secondary">{SITE.tagline}</p>
          <p className="mt-4 text-[16px] text-ink-secondary">
            Free, independent and evidence-based. No accounts, no advertising, no tracking cookies. Some tools remember your answers in this browser only, and never send them anywhere.
            This site was designed and built with help from AI tools; every figure links to the source it came from.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid gap-1 text-[16px]">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href}>{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="text-[16px] text-ink-secondary">
          <p className="label-mono text-ink-muted">Dataset</p>
          <p className="mt-2">
            Version <span className="font-mono">{meta.version}</span>, updated {formatDate(meta.updated)}.
          </p>
          <p>
            <Link href="/research/method/">How we calculate</Link> · <Link href="/research/">All sources</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
