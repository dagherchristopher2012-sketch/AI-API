/** Find checked claims that share key words with a new claim. Deterministic, no AI, no network. */
import type { VerdictT } from "@/data/schema";

export interface MythSummary {
  id: string;
  claim: string;
  verdict: VerdictT;
  short: string;
}

const STOP = new Set(
  "a an and are as at be but by can do does for from has have how i if in is it its just more of on or so than that the their them there these they this to too uses use used using was what when which who will with would you your ai".split(" "),
);

export function keywords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
      .map((w) => w.replace(/(ies)$/, "y").replace(/(?<!s)s$/, "")),
  );
}

/** Up to three checked claims sharing at least two key words, best first. */
export function closestMyths(claim: string, myths: MythSummary[], max = 3): MythSummary[] {
  const k = keywords(claim);
  return myths
    .map((m) => ({ m, score: [...keywords(`${m.claim} ${m.short}`)].filter((w) => k.has(w)).length }))
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((x) => x.m);
}
