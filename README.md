# AI Water Guide (working title)

A free, independent, evidence-based site that helps anyone understand how much water AI uses, why published figures disagree, and how to use AI with less waste.

**Less than you think. More than zero. Better by design.**

Every number on the site comes from a structured research dataset (`data/`), with its source, boundary, method and the date it was last checked. No accounts, no advertising, no tracking cookies.

## Status

| Area | Status |
|---|---|
| Home, with a "guess first" comparison | Built |
| Calculate: footprint calculator, provider/study comparison, within-study model comparison, everyday water comparisons | Built |
| Optimize: habit simulator and rule-based coach | Built |
| Fact-Check: Myth vs Reality Centre (10 claims) | Built |
| Fact-Check: AI claim checker (Claude Haiku 5.5, grounded in the dataset) | Built and tested against a mock API; switched on once the Worker is deployed with a key (see `docs/AI.md`) |
| Learn: lessons with paired, counterbalanced quizzes | Built |
| Research: library, method page, open dataset download | Built |
| Explore: water-stress map (WRI Aqueduct 4.0) and same-request, different-places simulator (Li et al., 18 locations) | Built |
| Solutions hub: 16 solutions for four audiences, each labelled proven, emerging or theoretical | Built |
| AI chat for the coach | Not planned: the rule-based coach covers the brief without per-request cost |
| Anonymous aggregate learning measurement (opt-in, totals shown from 30 people) | Built; active once the Worker is deployed (no AI key needed) |

Pages that are not built say so plainly; none of them shows placeholder data.

## Running it locally

Requires Node.js 22 or later.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Validates the dataset, then builds a static site into `out/` |
| `npm test` | Unit tests (calculator, optimizer, coach, quiz engine, formatting, Explore data) |
| `npm run typecheck` | TypeScript check |
| `npm run validate:data` | Validates `data/` and writes `public/data/dataset.json` |
| `npm run check:links` | Checks every source URL (needs network access) |
| `npm start` | Serves `out/` locally (downloads the `serve` package on first use) |

## How it is built

- **Next.js static export** (`output: "export"`): every page is plain HTML, CSS and a little JavaScript. No server is needed to run the site.
- **React, TypeScript, Tailwind CSS 4.** Icons from lucide-react.
- **Charts are hand-built SVG/HTML** sized to their container, each with a table view and keyboard focus, to keep pages light.
- **Data:** JSON files validated with Zod at build time. An invalid dataset stops the build.
- **Local storage only:** the calculator remembers your answers for the optimizer, and the quiz remembers your progress. Nothing is sent anywhere.

```
data/                 research dataset, myths, lessons, quiz, solutions, water stress, locations (JSON)
docs/                 DATA.md (dataset maintenance), CHANGELOG.md
scripts/              dataset validation, link checker, map outline builder (scripts/geo)
public/data/geo/      precomputed world outline (Natural Earth, Equal Earth projection)
worker/               Cloudflare Worker for the AI claim checker (see docs/AI.md)
src/app/              pages (one folder per route)
src/components/       UI, charts, calculator, optimizer, myths, learn, explore
src/data/             schema, loaders, calculator and optimizer configuration
src/lib/              pure logic: calc, optimize, coach, quiz, format
tests/                Vitest unit tests
```

## Scientific approach

- Estimates are shown as ranges where the evidence is a range, rounded to two significant figures.
- Figures counting different water (on-site, + electricity, lifecycle) are never ranked against each other.
- Where there is no published figure (for example Anthropic), the site says so instead of estimating one.
- Company figures are labelled company-reported. Secondary sources are flagged and never used in calculations.
- Savings in the optimizer are estimates, not verified outcomes. Habits without a published measurement (shorter replies) are suggested but not quantified.

See `src/app/research/method/page.tsx` (the Method page) and `docs/DATA.md`.

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | site build (optional) | Address of the Worker. Public; not a secret. Without it the claim checker shows only already-checked claims and the shared learning results are hidden. |
| `ANTHROPIC_API_KEY` | Worker secret: run `npm run setup:ai` (or `wrangler secret put`) | Never in this repository, `.env` files or the browser. |
| `AI_ENABLED`, `ALLOWED_ORIGINS`, `DAILY_CHECK_CAP`, `PER_VISITOR_DAILY_CAP`, `MAX_CLAIM_CHARS` | `worker/wrangler.jsonc` | Kill switch, CORS and spending limits. |

Full setup, costs and safeguards: `docs/AI.md`.

## Deployment

Not deployed yet. Step-by-step instructions for Cloudflare Pages (free) and the optional Worker: `docs/DEPLOY.md`. The full list of sources is in `docs/DATASETS.md`.

## Known limitations

- The 2024 LBNL US data-centre report could not be read from the build environment (its host blocks automated access), so it is marked secondary and not used in calculations. The full OpenAI technical report was not read; the site relies on OpenAI's summary page.
- Per-prompt figures describe chat prompts. Long agent sessions, image and video generation are not covered by the calculator.
- Model comparisons rest on one modelled preprint (Jegham et al. 2025).
- The quiz uses matched forms and random order, but a before-and-after design cannot rule out every bias, for example people being more careful the second time.
