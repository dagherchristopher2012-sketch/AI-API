import Link from "next/link";
import { ALL_PAGES, SITE } from "@/lib/site";
import { meta, sources } from "@/data";
import { formatDate } from "@/lib/format";
import { Mark } from "./SiteHeader";

const ABOUT = [
  { href: "/research/method/", label: "How we calculate" },
  { href: "/data/dataset.json", label: "Download the data" },
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface-alt">
      <div className="container-page grid gap-10 py-14 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="max-w-[44ch]">
          <p className="flex items-center gap-2 text-[17px] font-semibold text-ink">
            <Mark /> {SITE.name}
          </p>
          <p className="mt-3 text-[15px] text-ink-secondary">
            Free and independent. No accounts, ads or tracking cookies. Every figure links to one of {sources.length} public sources.
          </p>
        </div>
        <nav aria-label="Footer">
          <h2 className="t-head">Tools</h2>
          <ul className="grid gap-1">
            {ALL_PAGES.map((n) => (
              <li key={n.href}>
                <Link className="inline-flex min-h-10 items-center text-[15px] font-normal text-ink-secondary no-underline hover:text-accent-text" href={n.href}>
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="t-head">About the data</h2>
          <ul className="grid gap-1">
            {ABOUT.map((n) => (
              <li key={n.href}>
                <a className="inline-flex min-h-10 items-center text-[15px] font-normal text-ink-secondary no-underline hover:text-accent-text" href={n.href}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <p className="container-page py-6 text-[14px] text-ink-muted">
          Data version <span className="num">{meta.version}</span>, updated {formatDate(meta.updated)}. Built with help from AI tools.
        </p>
      </div>
    </footer>
  );
}
