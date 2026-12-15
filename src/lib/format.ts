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

/** Format a volume given in millilitres, choosing mL / L / m³ for readability. */
export function formatVolumeMl(ml: number, sig = 2): { value: string; unit: string } {
  if (ml < 1000) return { value: trim(roundSig(ml, sig)), unit: "mL" };
  if (ml < 1_000_000) return { value: trim(roundSig(ml / 1000, sig)), unit: "L" };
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
