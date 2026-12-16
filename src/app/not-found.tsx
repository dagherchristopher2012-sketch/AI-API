import Link from "next/link";
import { ALL_PAGES as NAV } from "@/lib/site";

export default function NotFound() {
  return (
    <section className="container-page py-20">
      <p className="label-mono text-ink-muted">Page not found</p>
      <h1 className="heading-1 mt-3">We couldn&apos;t find that page</h1>
      <p className="measure mt-4 text-ink-secondary">It may have moved. These are the main sections:</p>
      <ul className="mt-6 flex flex-wrap gap-3">
        <li><Link href="/" className="btn btn-secondary">Home</Link></li>
        {NAV.map((n) => (
          <li key={n.href}><Link href={n.href} className="btn btn-secondary">{n.label}</Link></li>
        ))}
      </ul>
    </section>
  );
}
