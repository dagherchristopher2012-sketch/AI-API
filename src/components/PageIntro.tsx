/** Page title in two tones (after Featurebase's section heads, captured on 21st.dev) with a one-line lead. */
export function PageIntro({ title, quiet, lead, children }: { title: string; quiet?: string; lead: string; children?: React.ReactNode }) {
  return (
    <section className="tinted">
      <div className="container-page pt-14 pb-12 text-center md:pt-20 md:pb-14">
        <h1 className="two-tone mx-auto max-w-[24ch] text-[clamp(36px,4.6vw,56px)]">
          {title}
          {quiet && <span>{quiet}</span>}
        </h1>
        <p className="body-l mx-auto mt-5 max-w-[60ch] text-ink-secondary">{lead}</p>
        {children}
      </div>
    </section>
  );
}
