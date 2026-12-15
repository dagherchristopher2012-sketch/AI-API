# AI claim checker: setup, costs and safeguards

The Fact-Check page's "Check your own claim" box has two layers:

1. **No AI, always on.** It shows the closest claims the site has already checked. This runs in the browser and costs nothing.
2. **AI, optional.** A Cloudflare Worker (`worker/`) asks Claude Haiku 5.5 (`claude-haiku-5-5`) to assess the claim using only the site's research dataset.

If the Worker is off, out of quota or unreachable, the page says so and the rest of the site is unaffected.

The personalised coach stays rule-based: its advice comes from deterministic rules, so a model would add cost without adding accuracy.

## What you need (one-time)

| What | Where | Cost |
|---|---|---|
| GitHub repository | github.com → New repository (private is fine) | Free |
| Cloudflare account on the **Workers Free** plan | dash.cloudflare.com → Sign up | Free. Past the daily limits, requests fail instead of being billed. Do not add a paid plan. |
| Anthropic API key | console.anthropic.com → API keys | Pay as you go. Buy a small amount of credit and **set a monthly spend limit** (Settings → Limits). |

## Deploying the Worker

From `worker/`:

```bash
npm install
```

```bash
npx wrangler login
```

```bash
npx wrangler secret put ANTHROPIC_API_KEY
```

Paste the key when asked. It is stored encrypted by Cloudflare and never appears in the repository, the browser or the logs.

Edit `wrangler.jsonc`: set `ALLOWED_ORIGINS` to the site's address (for example `https://your-site.pages.dev`). Then deploy:

```bash
npm run deploy
```

Build the site with the Worker's address:

```bash
NEXT_PUBLIC_FACT_CHECK_API=https://ai-water-guide-api.<your-subdomain>.workers.dev npm run build
```

`NEXT_PUBLIC_` values are public by design. This one is only the Worker's address, never a key.

## Spending controls

| Control | Setting | Default |
|---|---|---|
| Anthropic monthly spend limit | Anthropic Console | You set it. We suggest US$10. |
| Checks per day, whole site | `DAILY_CHECK_CAP` | 150 |
| Checks per day, per visitor (hashed IP) | `PER_VISITOR_DAILY_CAP` | 8 |
| Kill switch | `AI_ENABLED` = `"false"` | on |
| Output tokens per check | `MAX_OUTPUT_TOKENS` in `src/check.ts` | 1,500 |
| Claim length | `MAX_CLAIM_CHARS` | 400 characters |
| Repeated claims | answered from Cloudflare's cache for 30 days, free and uncounted | |
| Request timeout | 20 seconds, one retry | |

**Cost estimate**, at Claude Haiku 5.5's listed prices (US$0.10 per million input tokens, US$0.50 per million output tokens; check the Anthropic pricing page before relying on these):
- The evidence prompt is about 9,400 tokens and is prompt-cached.
- One uncached check costs roughly US$0.001–0.002.
- At the default cap of 150 checks a day, the worst case is about US$0.30 a day, or about US$9 a month.

## Safeguards

- **Grounded:** the system prompt contains only the site's dataset: sources, figures with verbatim quotes, and checked claims. The model is told not to use outside knowledge.
- **Checked on the server before anything is shown** (`src/check.ts`, `ground()`):
  - figure and claim IDs that are not in the dataset are removed;
  - a "fact" or "estimate" point without a valid citation is dropped;
  - a verdict with no remaining citation becomes "insufficient evidence";
  - **an answer that contains any number not found in the dataset or in the claim itself is rejected**, and the page shows the closest checked claims instead.
- **Our numbers, not the model's:** evidence values on the page come from the dataset, not from the model's wording.
- **Prompt injection:**
  - the claim is wrapped in `<claim>` tags with angle brackets removed;
  - the system prompt tells the model to treat it as data;
  - the output must match a fixed JSON schema (structured outputs);
  - the page renders it as plain text.
- **Scope:** text that is not about AI and water (or closely related environmental impact) is marked "not assessed".
- **Privacy:**
  - no accounts and no cookies;
  - the visitor limit uses a one-way hash of IP address plus date, kept for two days;
  - claims are not logged by the Worker;
  - Anthropic's handling of API inputs is governed by its commercial terms.
- **Origins:** only the site's own address may call the API (CORS). Every other origin gets 403.

## Testing locally without spending money

`worker/.dev.vars` (git-ignored) can point the Worker at a mock API:

```
ANTHROPIC_API_KEY=test-not-a-real-key
ANTHROPIC_BASE_URL=http://127.0.0.1:8790
```

Never set `ANTHROPIC_BASE_URL` in production. The grounding rules have unit tests in `tests/worker-ground.test.ts`.

## Changing the prompt or dataset

The prompt is rebuilt from `data/` at deploy time. Redeploy the Worker after any dataset change.

Cached answers are keyed by dataset version and `PROMPT_VERSION`:
- bump `data/meta.json` `version` when the dataset changes;
- bump `PROMPT_VERSION` in `src/check.ts` when the prompt or schema changes.
