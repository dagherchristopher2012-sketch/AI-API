/**
 * AI Water Guide API: POST /api/fact-check with {"claim": "..."}.
 * Order of checks: method, origin, size and shape → cache → kill switch → daily limits → model → grounding.
 * Every failure returns a JSON error the page can explain; the site's own content never depends on this.
 */
import Anthropic from "@anthropic-ai/sdk";
import { askModel, ground, GroundingError, MODEL, PROMPT_VERSION } from "./check";
import { DATASET_VERSION } from "./evidence";
import { normaliseClaim } from "./claim";
import type { UsageGuard } from "./guard";
export { UsageGuard } from "./guard";

const MAX_BODY_BYTES = 2048;
const CACHE_SECONDS = 30 * 24 * 3600;

type ErrorCode = "bad-request" | "too-long" | "forbidden-origin" | "disabled" | "daily-cap" | "visitor-cap" | "unavailable" | "ungrounded";

function cors(origin: string | null, env: Env): Record<string, string> {
  const allowed = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  return origin && allowed.includes(origin)
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" }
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

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const h = cors(origin, env);

    if (url.pathname === "/api/health") return json({ ok: true, ai: env.AI_ENABLED === "true", model: MODEL, dataset: DATASET_VERSION }, 200, h);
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
    if (hit) return json({ ...(await hit.json<object>()), cached: true }, 200, h);

    if (env.AI_ENABLED !== "true" || !env.ANTHROPIC_API_KEY) return fail("disabled", 503, h);

    // Visitor key: a one-way hash of IP + day; the IP itself is never stored.
    const day = new Date().toISOString().slice(0, 10);
    const visitor = (await sha256(`${request.headers.get("CF-Connecting-IP") ?? "unknown"}|${day}`)).slice(0, 24);
    const ns = env.GUARD as unknown as DurableObjectNamespace<UsageGuard>;
    const guard = ns.get(ns.idFromName(day));
    const decision = await guard.take(visitor, Number(env.DAILY_CHECK_CAP), Number(env.PER_VISITOR_DAILY_CAP));
    if (!decision.ok) return fail(decision.reason!, 429, h);

    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, baseURL: env.ANTHROPIC_BASE_URL || undefined, timeout: 20_000, maxRetries: 1 });
    try {
      const { answer, usage } = await askModel(client, claim);
      ctx.waitUntil(guard.addTokens(usage.input_tokens, usage.cache_read_input_tokens ?? 0, usage.output_tokens));
      const result = ground(answer, claim, DATASET_VERSION);
      ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(result), { headers: { "Cache-Control": `public, max-age=${CACHE_SECONDS}` } })));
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
