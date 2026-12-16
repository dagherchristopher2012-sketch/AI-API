# Project handoff: AI Water Guide

Everything a new assistant (or person) needs to pick up this project. Read this first, then `README.md`.

Last updated: 15 December 2026.

---

## 1. What this is

A free, independent, evidence-based website that explains how much water AI uses, why published figures disagree, and how to use AI with less waste.

- **Tagline:** "Less than you think. More than zero. Better by design."
- **Working title:** "AI Water Guide". No final name has been chosen. The name lives in `src/lib/site.ts`, so changing it is a one-line edit. Shortlisted: Wellsourced, How Thirsty Is AI?, AI Water Guide.
- **Audience:** everyday AI users, students, teachers, sceptics.
- **Competitors studied:** aiwateruse.org and wateruse.ai.

### Rules the owner set (do not break these)

- **Science**
  - Never invent studies, citations, statistics, model-specific figures, savings or user numbers.
  - Every number traces to a source in `data/sources.json`.
  - Show uncertainty and ranges, and label estimates as estimates.
  - Stay neutral: neither pro-AI nor anti-AI.
- **Cost**
  - Completely free to run.
  - The only approved paid service is the Claude Haiku 5.5 API, model id `claude-haiku-5-5`, for the AI claim checker.
  - Never add paid services or anything that bills automatically past a free tier.
- **Privacy**
  - No accounts, no tracking cookies, no ads.
  - Collect the minimum. Learning results are anonymous, opt-in totals only.
  - Site-wide impact counts (approved by the owner, 16 December 2026): anonymous "one more" counts only, no identifiers, answers or AI choice; browsers with Global Privacy Control or Do Not Track are not counted. See `worker/src/impact.ts`.
- **Secrets**
  - API keys never go in the browser, in the repository, or in chat.
  - The repository is **public**.
- **Approval**
  - Ask the owner before paid services, big new features, new major dependencies or irreversible changes.
  - Don't ask about small implementation details.
  - The owner prefers speed and recommended defaults over long option lists.

---

## 2. Where things are

| Thing | Location |
|---|---|
| Code | GitHub, `dagherchristopher2012-sketch/AI-API` (public, branch `main`) |
| Live website | https://ai-water-guide.dagherchristopher2012.workers.dev (Cloudflare Worker `ai-water-guide`, static assets) |
| AI service | Cloudflare Worker `ai-water-guide-api`, intended address https://ai-water-guide-api.dagherchristopher2012.workers.dev. **Its first deploy failed; see section 6.** |
| Cloudflare plan | Workers **Free** (no paid plan; requests fail at the limit instead of being billed) |
| Anthropic | The owner has an API key and a **US$10/month spend limit** set in the Anthropic Console |
| Design system | "Field Guide" (Direction D base with Direction A's rigour), published as a Claude artifact during design |

---

## 3. Tech stack

- **Site:**
  - Next.js 16 as a **static export** (`output: "export"`, builds to `out/`)
  - React 19, TypeScript, Tailwind CSS 4, zod, lucide-react
  - Fonts self-hosted via `next/font`: Lexend (headings), Atkinson Hyperlegible Next (body), Atkinson Hyperlegible Mono (numbers)
  - No backend: the site is plain HTML/CSS/JS
- **AI service (`worker/`):** a separate Cloudflare Worker.
  - Libraries: `@anthropic-ai/sdk` and zod.
  - State: Durable Objects (SQLite, free plan) for usage limits, anonymous learning totals and anonymous impact counts.
  - Cache: Cloudflare's Cache API for repeated claims.
- **Tests:** vitest (48 tests), plus TypeScript checks for both the site and the Worker.

### Commands (run in the project root; Node 22+)

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

```bash
npm test
```

```bash
npm run typecheck
```

- `npm run build` first validates the data (`prebuild`), then builds to `out/`, then writes `out/_headers` with security headers (`postbuild`).
- `npm run check:links` checks that every source URL still responds.
- Worker, from `worker/`: `npm install`, `npm run dev`, `npm run deploy`, `npm test`.

---

## 4. Project layout

```
data/            The research dataset: the single source of truth
  sources.json     17 sources (title, org, date, URL, boundaries, limitations, verified date)
  figures.json     51 figures, each with a verbatim quote from its source
  myths.json       10 claims with verdicts
  lessons.json, quiz.json, solutions.json, locations.json, water-stress.json, meta.json
src/app/         Pages: / calculate optimize fact-check research, plus 404
src/components/  UI by feature (home, calculator, optimizer, factcheck, myths, research, ui)
src/lib/         Pure logic: calc, optimize, quiz, format, claim-match, api, site
src/data/        Schema (zod) and loaders for data/
scripts/         validate-data.ts, write-headers.ts, check-links.ts, geo/
tests/           vitest tests (site logic + Worker grounding + learning totals + impact counts)
worker/          The AI service (Cloudflare Worker)
docs/            AI.md, DEPLOY.md, DATA.md, DATASETS.md, CHANGELOG.md
wrangler.jsonc   Deploy config for the website Worker (serves out/)
.env.production  Public address of the AI Worker (not a secret)
tsconfig.build.json  Type-check config used by `next build` (excludes tests and worker)
```

To update the research, edit the JSON in `data/` and run `npm run build`; the build validates the data. Instructions are in `docs/DATA.md`.

---

## 5. Features (all built)

| Page | What's there |
|---|---|
| Home | Blue light-field hero with the live estimate card (your year beside everyday water use), three evidence cards, a tour of the tools, what we do / don't, closing banner |
| Calculate | Footprint calculator (only choices with data), provider/study comparison, everyday and product water comparisons (with AI) |
| Reduce (`/optimize/`) | Five plain questions, then one clear change with its estimated saving, from a **rule-based** coach (no AI) |
| Fact-Check | Myth vs Reality Centre (10 claims, five verdicts) plus "Check your own claim" (instant match against our myths, then the optional AI check) |
| Sources (`/research/`) | Searchable library, method page, dataset download |

Learn, Explore and Solutions were removed on 16 Dec 2026 to keep the site to what people need (see `docs/CHANGELOG.md`). Look: light and friendly, after Simple Analytics and Featurebase on 21st.dev (see `CLAUDE.md` and `.21st/design.json`).

Quality checks already done:
- An automated accessibility audit (axe, WCAG 2.2 AA) found 0 problems in light and dark mode, on desktop and phone (before the 16 Dec redesign; rerun it).
- No page runs off the screen on phones or tablets.
- Every quote matches its source word for word.
- The calculator results were recomputed independently and match.
- Each page loads about 185 KB of compressed JavaScript.

---

## 6. Current status and the one open problem

- **Website:** deployed and live on Cloudflare from GitHub (Workers & Pages → "From Git repository", project `ai-water-guide`, build command `npm run build`, deploy command `npx wrangler deploy`).
- **AI Worker (`ai-water-guide-api`):** live since 16 December 2026, deployed from this Mac with `npm run setup:ai` (Claude ran it; the owner only signed in to Cloudflare once). `/api/health` reports `keySet: true`, model `claude-haiku-5-5`. The key was copied from `worker/.dev.vars` straight into the Cloudflare secret `ANTHROPIC_API_KEY`, never shown.
  - The older Git-connected `ai-water-guide-api` project in the Cloudflare dashboard may still fail on each push (its Root directory is probably not `worker`). That doesn't affect the live Worker. Either set Root directory to `worker` there, or delete that Git connection and keep deploying with `npm run setup:ai`.
- **Redeploy or change the key (one step):** on a Mac with the repo cloned, double-click `Set up AI key.command`, or run `npm run setup:ai` from the project root. It installs the tools, signs in to Cloudflare in the browser, deploys the AI Worker from the command line, asks for the Anthropic key with hidden typing and saves it straight to Cloudflare as the secret `ANTHROPIC_API_KEY`, then checks `/api/health` reports `keySet: true`. The key is never printed, saved to a file or committed. Run it again to change the key.
- **Run it all on your own computer:** `npm run dev:ai` (or double-click `Run locally with AI.command`). The first time it asks for the key with hidden typing and saves it to `worker/.dev.vars` (ignored by Git), then starts the AI service on port 8787 and the site on http://localhost:3000. `npm run dev:ai -- --new-key` replaces the key.
- **Dashboard route instead:** after the Worker deploys, `ai-water-guide-api` → Settings → Variables and Secrets → Add → type **Secret**, name `ANTHROPIC_API_KEY`, value = the owner's key. **The owner pastes the key themselves.**
- **Test:** on the site, go to Fact-Check → "Check your own claim" and try "ChatGPT uses a bottle of water per email". A sourced assessment should appear in a few seconds.
- No site change is needed after that. The site already points at `https://ai-water-guide-api.dagherchristopher2012.workers.dev` (`.env.production`), and the Worker already accepts requests from the live site (`ALLOWED_ORIGINS` in `worker/wrangler.jsonc`).
- **If either Worker is renamed,** update `.env.production`, `ALLOWED_ORIGINS` in `worker/wrangler.jsonc`, and the `name` fields in both `wrangler.jsonc` files.

---

## 7. How the AI claim checker stays safe and cheap

Full details are in `docs/AI.md`.

- **Grounding**
  - The model sees only our dataset (sources, figures with quotes, checked claims) and must cite figure and claim IDs.
  - The Worker then removes unknown citations and drops uncited points.
  - It rejects the whole answer if any number in it isn't in our evidence or the user's claim.
  - Figures shown come from our data, not the model's wording.
  - Off-topic claims are not assessed.
- **Limits**
  - 150 AI checks per day for the whole site.
  - 8 per visitor per day.
  - 400-character claims, 1,500 output tokens, 20-second timeout.
  - Requests only from the site's own address.
  - Kill switch: `AI_ENABLED`.
- **Cost**
  - About US$0.001–0.002 per check.
  - Worst case about US$9 a month with the default caps; the Anthropic limit is US$10.
  - Repeated claims are served free from a 30-day cache.
- **No AI key or Worker?** The site still works. The checker says the AI check is unavailable, and everything else is unaffected.

---

## 8. Still undecided (ask the owner)

1. **Site name** (currently "AI Water Guide").
2. **Licence:** the recommendation is MIT for code and CC BY 4.0 for the site's own data and writing. There's no LICENSE file yet, and `package.json` says MIT only as a default.
3. **Custom domain:** none yet. The free `workers.dev` address is in use.

---

## 9. Known limitations

- LBNL's 2024 report is cited second-hand only, because its host blocks automated access. It isn't used in calculations.
- OpenAI's figures come from its summary page; the full technical report wasn't read.
- Data goes stale quickly, so review `data/` every quarter. The last verified dates are in each entry.
- The two "Failed to find font override values" build warnings are harmless.

---

## 10. Working style that suits this owner

- Be brief and give one clear next step at a time.
- Do the work rather than listing options; use recommended defaults.
- When the owner must act in a dashboard, give exact click paths and the exact values to type.
- Never ask for passwords or have keys pasted into chat. Keys go straight into Cloudflare.
