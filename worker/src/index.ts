/**
 * AI Water Guide API.
 *   POST /api/fact-check {"claim": "..."}  AI claim check (Claude Haiku 5.5)
 *   POST /api/learn, GET /api/learn       anonymous learning totals (no AI)
 *   POST /api/impact, GET /api/impact     anonymous site-wide impact counts (no AI)
 * Order of checks: method, origin, size and shape → cache → kill switch → daily limits → model → grounding.
 * Every failure returns a JSON error the page can explain; the site's own content never depends on this.
 */
import Anthropic from "@anthropic-ai/sdk";
import { askModel, ground, GroundingError, MODEL, PROMPT_VERSION } from "./check";
import { DATASET_VERSION } from "./evidence";
import { normaliseClaim } from "./claim";
import type { UsageGuard } from "./guard";
import { Submission } from "./learn";
import type { LearnStats } from "./learn-do";
import { ImpactEvent, type ImpactEventT } from "./impact";
import type { ImpactStats } from "./impact-do";
export { UsageGuard } from "./guard";
export { LearnStats } from "./learn-do";
export { ImpactStats } from "./impact-do";

const MAX_BODY_BYTES = 2048;
const CACHE_SECONDS = 30 * 24 * 3600;

type ErrorCode = "bad-request" | "too-long" | "forbidden-origin" | "disabled" | "daily-cap" | "visitor-cap" | "unavailable" | "ungrounded";

function cors(origin: string | null, env: Env): Record<string, string> {
  const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  return origin && allowed.includes(origin)
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" }
    : {};
}

function json(body: unknown, status: number, headers: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...headers },
  });
}
const fail = (code: ErrorCode, status: number, h: Record<string, string>) => json({ error: code }, status, h);

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Visitor key: a one-way hash of IP + day; the IP itself is never stored. */
async function visitorKey(request: Request, day: string): Promise<string> {
  return (await sha256(`${request.headers.get("CF-Connecting-IP") ?? "unknown"}|${day}`)).slice(0, 24);
}
function guardFor(env: Env, day: string) {
  const ns = env.GUARD as unknown as DurableObjectNamespace<UsageGuard>;
  return ns.get(ns.idFromName(day));
}
function learnStats(env: Env) {
  const ns = env.LEARN as unknown as DurableObjectNamespace<LearnStats>;
  return ns.get(ns.idFromName("all"));
}

function impactStats(env: Env) {
  const ns = env.IMPACT as unknown as DurableObjectNamespace<ImpactStats>;
  return ns.get(ns.idFromName("all"));
}

/** Add one impact event if this visitor is under today's limit. Never fails the request it rides on. */
async function countImpact(request: Request, env: Env, e: ImpactEventT): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  if (!(await guardFor(env, day).takeImpact(await visitorKey(request, day), Number(env.IMPACT_VISITOR_DAILY_CAP ?? 12)))) return false;
  await impactStats(env).add(e);
  return true;
}

/** Anonymous impact counts: POST adds one event ({"event":"estimate"} or {"event":"change","change":"regen"}); GET returns totals. */
async function impact(request: Request, env: Env, h: Record<string, string>): Promise<Response> {
  if (request.method === "GET") return json(await impactStats(env).read(), 200, { ...h, "Cache-Control": "public, max-age=60" });
  if (request.method !== "POST") return fail("bad-request", 405, h);
  if (!Object.keys(h).length) return fail("forbidden-origin", 403, h);
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) return fail("bad-request", 415, h);
  const raw = await request.text();
  if (raw.length > 256) return fail("too-long", 413, h);
  let parsed;
  try {
    parsed = ImpactEvent.safeParse(JSON.parse(raw));
  } catch {
    return fail("bad-request", 400, h);
  }
  if (!parsed.success) return fail("bad-request", 400, h);
  if (!(await countImpact(request, env, parsed.data))) return fail("visitor-cap", 429, h);
  return json({ ok: true }, 200, h);
}

/** Anonymous learning results: POST adds one person's before/after per idea; GET returns totals. */
async function learn(request: Request, env: Env, h: Record<string, string>): Promise<Response> {
  if (request.method === "GET") return json(await learnStats(env).read(), 200, { ...h, "Cache-Control": "public, max-age=300" });
  if (request.method !== "POST") return fail("bad-request", 405, h);
  if (!Object.keys(h).length) return fail("forbidden-origin", 403, h);
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) return fail("bad-request", 415, h);
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail("too-long", 413, h);
  let parsed;
  try {
    parsed = Submission.safeParse(JSON.parse(raw));
  } catch {
    return fail("bad-request", 400, h);
  }
  if (!parsed.success) return fail("bad-request", 400, h);
  const day = new Date().toISOString().slice(0, 10);
  if (!(await guardFor(env, day).takeLearn(await visitorKey(request, day), Number(env.PER_VISITOR_DAILY_CAP)))) return fail("visitor-cap", 429, h);
  await learnStats(env).add(parsed.data);
  return json({ ok: true }, 200, h);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const h = cors(origin, env);

    if (url.pathname === "/api/health") return json({ ok: true, ai: env.AI_ENABLED === "true", keySet: Boolean(env.ANTHROPIC_API_KEY), model: MODEL, dataset: DATASET_VERSION }, 200, h);
    if (request.method === "OPTIONS" && (url.pathname === "/api/fact-check" || url.pathname === "/api/learn" || url.pathname === "/api/impact"))
      return new Response(null, { status: Object.keys(h).length ? 204 : 403, headers: h });
    if (url.pathname === "/api/learn") return learn(request, env, h);
    if (url.pathname === "/api/impact") return impact(request, env, h);
    if (url.pathname !== "/api/fact-check") return fail("bad-request", 404, h);
    if (request.method === "OPTIONS") return new Response(null, { status: Object.keys(h).length ? 204 : 403, headers: h });
    if (request.method !== "POST") return fail("bad-request", 405, h);
    if (!Object.keys(h).length) return fail("forbidden-origin", 403, h);
    if (!request.headers.get("Content-Type")?.startsWith("application/json")) return fail("bad-request", 415, h);

    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return fail("too-long", 413, h);
    let claim: string;
    try {
      const body = JSON.parse(raw) as { claim?: unknown };
      if (typeof body.claim !== "string") return fail("bad-request", 400, h);
      claim = normaliseClaim(body.claim);
    } catch {
      return fail("bad-request", 400, h);
    }
    if (claim.length < 8) return fail("bad-request", 400, h);
    if (claim.length > Number(env.MAX_CLAIM_CHARS)) return fail("too-long", 413, h);

    // Cached answers cost nothing and do not count against limits.
    const cacheKey = new Request(`https://cache.invalid/fc/${await sha256(`${PROMPT_VERSION}|${DATASET_VERSION}|${claim.toLowerCase()}`)}`);
    const cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) {
      ctx.waitUntil(countImpact(request, env, { event: "claim" }).catch(() => false));
      return json({ ...(await hit.json<object>()), cached: true }, 200, h);
    }

    if (env.AI_ENABLED !== "true" || !env.ANTHROPIC_API_KEY) return fail("disabled", 503, h);

    const day = new Date().toISOString().slice(0, 10);
    const guard = guardFor(env, day);
    const visitor = await visitorKey(request, day);
    const decision = await guard.take(visitor, Number(env.DAILY_CHECK_CAP), Number(env.PER_VISITOR_DAILY_CAP));
    if (!decision.ok) return fail(decision.reason!, 429, h);

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, timeout: 20_000, maxRetries: 1 });
    try {
      const { answer, usage } = await askModel(client, claim);
      ctx.waitUntil(guard.addTokens(usage.input_tokens, usage.cache_read_input_tokens ?? 0, usage.output_tokens));
      const result = ground(answer, claim, DATASET_VERSION);
      ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(result), { headers: { "Cache-Control": `public, max-age=${CACHE_SECONDS}` } })));
      ctx.waitUntil(countImpact(request, env, { event: "claim" }).catch(() => false));
      return json({ ...result, cached: false }, 200, h);
    } catch (e) {
      if (e instanceof GroundingError) {
        console.warn("ungrounded answer", e.message);
        return fail("ungrounded", 422, h);
      }
      if (e instanceof Anthropic.RateLimitError) console.warn("anthropic rate limit");
      else if (e instanceof Anthropic.AuthenticationError) console.error("anthropic key rejected");
      else if (e instanceof Anthropic.APIError) console.error("anthropic error", e.status);
      else console.error("checker failure", (e as Error).message);
      return fail("unavailable", 503, h);
    }
  },
} satisfies ExportedHandler<Env>;
