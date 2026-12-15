export function PageIntro({ eyebrow, title, lead, children }: { eyebrow: string; title: string; lead: string; children?: React.ReactNode }) {
  return (
    <section className="border-b border-border bg-surface">
      <div className="container-page py-12 md:py-16">
        <p className="label-mono text-ink-muted">{eyebrow}</p>
        <h1 className="heading-1 mt-3 max-w-[22ch] md:display-l">{title}</h1>
        <p className="body-l mt-4 measure text-ink-secondary">{lead}</p>
        {children}
      </div>
    </section>
  );
}
