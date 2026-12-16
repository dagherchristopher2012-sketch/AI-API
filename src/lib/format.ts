/** Number formatting that never shows more precision than the evidence supports. */

/** Round to n significant figures (default 2: our estimates are rarely better than that). */
export function roundSig(x: number, n = 2): number {
  if (x === 0 || !Number.isFinite(x)) return x;
  const p = Math.pow(10, n - Math.ceil(Math.log10(Math.abs(x))));
  return Math.round(x * p) / p;
}

function trim(x: number): string {
  // Avoid "1.0e-3" and trailing zeros; keep grouping for big numbers.
  return x.toLocaleString("en-GB", { maximumFractionDigits: 6 });
}

/** Format a volume given in millilitres, choosing mL / L / m³ for readability. Litres up to 100,000 L: easier to picture than m³. */
export function formatVolumeMl(ml: number, sig = 2): { value: string; unit: string } {
  if (ml < 1000) return { value: trim(roundSig(ml, sig)), unit: "mL" };
  if (ml < 100_000_000) return { value: trim(roundSig(ml / 1000, sig)), unit: "L" };
  return { value: trim(roundSig(ml / 1_000_000, sig)), unit: "m³" };
}

export function volumeText(ml: number, sig = 2): string {
  const v = formatVolumeMl(ml, sig);
  return `${v.value} ${v.unit}`;
}

/** "10–50 mL" — both ends in the unit of the upper end. */
export function rangeText(lowMl: number, highMl: number, sig = 2): string {
  const hi = formatVolumeMl(highMl, sig);
  const div = hi.unit === "mL" ? 1 : hi.unit === "L" ? 1000 : 1_000_000;
  const lo = trim(roundSig(lowMl / div, sig));
  if (lo === hi.value) return `${hi.value} ${hi.unit}`;
  return `${lo}–${hi.value} ${hi.unit}`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  if (!m) return String(y);
  const mon = months[m - 1];
  return d ? `${d} ${mon} ${y}` : `${mon} ${y}`;
}

/** A number as published, with large values in words ("5.4 million"). No added precision. */
export function numText(n: number): string {
  const words: [number, string][] = [[1e9, "billion"], [1e6, "million"]];
  for (const [d, w] of words) if (Math.abs(n) >= d) return `${+(n / d).toPrecision(3)} ${w}`;
  return n.toLocaleString("en-GB", { maximumFractionDigits: 3 });
}

const UNIT_TEXT: Record<string, (v: string) => string> = {
  m3: (v) => `${v} m³`,
  x: (v) => `${v}-fold`,
  "%": (v) => `${v}%`,
};

/** A dataset figure's value or range with its unit, e.g. "10–50 mL", "33-fold", "0.38–0.6 billion m³". */
export function figureValueText(f: { value?: number; low?: number; high?: number; unit: string; qualifier?: string }): string {
  const fmt = UNIT_TEXT[f.unit] ?? ((v: string) => `${v} ${f.unit}`);
  if (f.value !== undefined) return (f.qualifier ? `${f.qualifier} ` : "") + fmt(numText(f.value));
  const lo = numText(f.low!), hi = numText(f.high!);
  const [lw, hw] = [lo.split(" ")[1], hi.split(" ")[1]];
  return fmt(lw && lw === hw ? `${lo.split(" ")[0]}–${hi}` : `${lo}–${hi}`);
}

/** How a person would cite a source: the company for company reports, otherwise "Surname et al.", then the year. */
export function shortCite(s: { authors: string[]; organisation?: string; independence?: string; published: string }): string {
  const year = s.published.slice(0, 4);
  const last = (n: string) => n.trim().split(/\s+/).pop()!;
  let who: string;
  if (s.independence === "company-reported" && s.organisation) who = s.organisation;
  else if (s.authors.length >= 3) who = `${last(s.authors[0]!)} et al.`;
  else if (s.authors.length === 2) who = `${last(s.authors[0]!)} and ${last(s.authors[1]!)}`;
  else who = s.authors[0]!;
  return `${who}, ${year}`;
}
