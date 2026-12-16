"use client";

/**
 * Check your own claim. Two layers:
 * 1. Instantly, with no AI and no network: the closest claims we have already checked.
 * 2. If the AI checker is switched on: an assessment by Claude Haiku 5.5 that the server has
 *    grounded in our dataset. Every number shown in the evidence comes from our data, not the model.
 */
import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { GlowCard } from "@/components/ui/spotlight-card";
import { WaterRippleButton } from "@/components/ui/waterripplebutton";
import { VerdictBadge } from "@/components/VerdictBadge";
import type { VerdictT } from "@/data/schema";
import { closestMyths, type MythSummary } from "@/lib/claim-match";
import { API_URL as API } from "@/lib/api";

const MAX = 400;

interface FigureCard {
  id: string;
  label: string;
  valueText: string;
  per: string;
  sourceId: string;
  sourceTitle: string;
  companyReported: boolean;
}
interface Result {
  centralClaim: string;
  verdict: VerdictT | "not-assessed";
  inScope: boolean;
  summary: string;
  points: { kind: "fact" | "estimate" | "context"; text: string; figures: FigureCard[] }[];
  missingContext: string[];
  uncertainty: string;
  relatedClaims: { id: string; claim: string; verdict: VerdictT }[];
  model: string;
  datasetVersion: string;
  cached?: boolean;
}

const ERRORS: Record<string, string> = {
  disabled: "The AI checker is switched off right now.",
  "daily-cap": "Today's free AI checks have all been used. They reset at midnight UTC.",
  "visitor-cap": "You have reached today's limit of AI checks from this connection. It resets at midnight UTC.",
  ungrounded: "The AI's answer did not match our sources closely enough, so we are not showing it.",
  "too-long": `Please shorten the claim to ${MAX} characters or fewer.`,
  "bad-request": "Please write the claim as a sentence of at least a few words.",
};
const KIND: Record<string, string> = { fact: "Fact", estimate: "Estimate", context: "Context" };

export function ClaimChecker({ myths }: { myths: MythSummary[] }) {
  const id = useId();
  const [claim, setClaim] = useState("");
  const [matches, setMatches] = useState<MythSummary[] | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const text = claim.trim();
    if (text.length < 8) {
      setError(ERRORS["bad-request"]!);
      return;
    }
    setMatches(closestMyths(text, myths));
    setResult(null);
    setError(null);
    if (!API) {
      setError("The AI checker is not switched on for this copy of the site.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`${API}/api/fact-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ claim: text }),
        signal: AbortSignal.timeout(45_000),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.verdict) setResult(body as Result);
      else setError(ERRORS[body.error as string] ?? "We couldn't reach the AI checker. Please try again later.");
    } catch {
      setError("We couldn't reach the AI checker. Please try again later.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[860px]">
      <form onSubmit={submit} className="card-pop glow grid gap-4 p-4 md:p-5">
        <label htmlFor={`${id}-claim`} className="sr-only">
          Your claim
        </label>
        <p id={`${id}-help`} className="sr-only">
          A sentence about AI and water. Please don&apos;t include personal information.
        </p>
        <textarea
          id={`${id}-claim`}
          aria-describedby={`${id}-help ${id}-count`}
          value={claim}
          maxLength={MAX}
          rows={2}
          onChange={(e) => setClaim(e.target.value)}
          className="field resize-none !border-0 !bg-transparent !shadow-none text-[clamp(20px,2.2vw,26px)] font-medium leading-snug focus:!shadow-none"
          placeholder="Asking a chatbot one question uses a litre of water"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span id={`${id}-count`} className="pl-3 text-[14px] text-ink-muted tabular">
            {claim.length} / {MAX}
          </span>
          <WaterRippleButton type="submit" size="lg" shape="pill" disabled={busy} aria-disabled={busy}>
            {busy ? "Checking…" : "Check this claim"}
          </WaterRippleButton>
        </div>
      </form>

      <div aria-live="polite" aria-busy={busy} className="mt-8 grid gap-8">
        {matches && (
          <section aria-labelledby={`${id}-m`}>
            <h3 id={`${id}-m`} className="heading-3">
              Claims we have already checked
            </h3>
            {matches.length ? (
              <ul className="mt-3 grid gap-3">
                {matches.map((m) => (
                  <li key={m.id} className="card glow p-5">
                    <VerdictBadge verdict={m.verdict} />
                    <p className="mt-2 font-bold">
                      <a href={`#${m.id.toLowerCase()}`}>{m.claim}</a>
                    </p>
                    <p className="mt-1 text-[16px] text-ink-secondary">{m.short}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-ink-secondary">None of our checked claims looks close to this one.</p>
            )}
          </section>
        )}

        {busy && <p className="text-ink-secondary">Checking against our research library…</p>}
        {error && (
          <p role="alert" className="border-t border-border py-4">
            {error} The <Link href="/research/">research library</Link> has every source we use.
          </p>
        )}
        {result && <AiResult r={result} />}
      </div>
    </div>
  );
}

function AiResult({ r }: { r: Result }) {
  return (
    <GlowCard as="section" aria-labelledby="ai-result-h" className="p-6 md:p-8">
      <p className="label-mono text-ink-muted">AI assessment · grounded in our research library</p>
      <h3 id="ai-result-h" className="heading-3 mt-2">
        {r.centralClaim}
      </h3>
      <div className="mt-3">
        {r.verdict === "not-assessed" ? <span className="chip">Not assessed</span> : <VerdictBadge verdict={r.verdict} />}
      </div>
      <p className="mt-4">{r.inScope ? r.summary : "This doesn't look like a claim about AI and water, so we haven't assessed it. The checker only covers AI's water use and related environmental questions."}</p>

      {r.points.length > 0 && (
        <ul className="mt-5 grid gap-3">
          {r.points.map((p, i) => (
            <li key={i} className="border-t border-border py-4">
              <span className="chip">{KIND[p.kind]}</span>
              <p className="mt-2">{p.text}</p>
              {p.figures.map((f) => (
                <p key={f.id} className="mt-2 text-[16px] text-ink-secondary">
                  <span className="font-bold text-ink">{f.valueText}</span> · {f.label}.{" "}
                  {f.companyReported && <span>Company-reported. </span>}
                  <Link href={`/research/#${f.sourceId}`}>{f.sourceTitle}</Link>
                </p>
              ))}
            </li>
          ))}
        </ul>
      )}
      {r.missingContext.length > 0 && (
        <>
          <h4 className="mt-5 font-bold">Missing context</h4>
          <ul className="mt-2 list-disc pl-5">
            {r.missingContext.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </>
      )}
      {r.uncertainty && (
        <>
          <h4 className="mt-5 font-bold">What is uncertain</h4>
          <p className="mt-1">{r.uncertainty}</p>
        </>
      )}
      {r.relatedClaims.length > 0 && (
        <p className="mt-5 text-[16px]">
          Related:{" "}
          {r.relatedClaims.map((c, i) => (
            <span key={c.id}>
              {i > 0 && " · "}
              <a href={`#${c.id.toLowerCase()}`}>{c.claim}</a>
            </span>
          ))}
        </p>
      )}
      <p className="mt-6 border-t border-border pt-4 text-[14px] text-ink-muted">
        Written by an AI model (Claude Haiku 5.5) using only our research library, dataset {r.datasetVersion}. Our server removes any citation that isn&apos;t in
        the library and rejects answers with numbers that aren&apos;t in our sources, but the AI can still get things wrong. Check the sources before relying on it.
        {r.cached && " This answer was saved from an earlier identical question."}
      </p>
    </GlowCard>
  );
}
