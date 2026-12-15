# Changelog

## Dataset 0.1.0 (15 December 2026)

- First release: 17 sources, 51 figures, 10 myth checks, 7 lessons, 14 quiz questions.
- Added a `qualifier` field so a figure the source gives as a bound ("over 200 mL") is shown as one.
- Added `solutions.json` (16 solutions), `water-stress.json` (WRI Aqueduct 4.0 baseline water stress for 189 countries and 8 US states) and `locations.json` (Li et al. Table 1, 18 data-centre locations).
- Corrected the WRI Aqueduct source against its technical note: baseline water stress compares total water *demand* (not withdrawals) with renewable supply. Added WRI's own caveats: the results are not validated, and the indicator has limited value at a local scale.

## Site

### Stage 6: launch preparation

- Learn: opt-in sharing of anonymous before/after results per idea; site-wide totals shown only once 30 people have shared (Worker endpoint, no AI).
- 404 page, site icon, robots.txt, and security headers written at build time (`out/_headers`).
- `docs/DEPLOY.md` (Cloudflare Pages, free) and `docs/DATASETS.md` (every source, ready to share).
- `NEXT_PUBLIC_FACT_CHECK_API` renamed to `NEXT_PUBLIC_API_URL`, since the Worker now serves both features.

### Stage 4, increment 2: AI claim checker

- Fact-Check: "Check your own claim" shows the closest already-checked claims instantly, with no AI.
- Cloudflare Worker calling Claude Haiku 5.5 with the dataset as a cached system prompt and structured JSON output.
- The server removes unknown citations, drops uncited facts and rejects answers with numbers not in the evidence.
- Controls: daily and per-visitor caps (Durable Object), 30-day answer cache, kill switch, CORS, token and length limits, timeout.
- Tested end to end against a mock API; no live calls yet.

### Stage 5, testing

- Accessibility: axe-core (WCAG 2.2 AA + best practice) on every page, light and dark, desktop and phone: 0 violations after fixes. Links are now underlined; scrollable tables are focusable, labelled regions.
- Data audit: every quote in figures, solutions, myths and locations matched word for word against the downloaded source; every calculator output recomputed independently and matched.
- Sources: OpenAI chief executive's blog post read at source and marked primary; LBNL report link moved to its eScholarship record (still secondary: the host blocks automated access).
- Precision: shower ("more than 16 gallons") and efficient toilet ("1.28 gallons or less") now carry their qualifiers.
- Error handling: the map reports a failure and points to the table; corrupted or blocked browser storage causes no errors; pages remain readable with JavaScript off.

### Stage 4, increment 1

- Explore: world water-stress map (lazy-loaded, with country finder, table view and a "limits of this map" note). No data-centre sites are marked, so no request is tied to a place.
- Explore: chart of water per request at 18 locations, split into on-site and power-plant water, beside each site's water stress; and a "same work, two places" simulator, labelled as an illustrative scenario.
- Solutions hub: individuals, schools, businesses and AI companies. Each solution gives its status, the reason for it, trade-offs and verbatim evidence.

### Stage 3, increment 2

- Myth vs Reality Centre with verdict filter and evidence for each claim.
- Optimizer: avoided prompts and model switching are quantified; shorter replies are suggested but not quantified.
- Rule-based coach, ranked by estimated saving, practicality and disruption. "I'll try this" is kept on the device only.
- Learn: seven lessons with paired, counterbalanced quizzes and per-idea results.
- Charts are now drawn at their real width so text stays legible on phones.

### Stage 3, increment 1

- Design system, layout and navigation.
- Research library, method page and open dataset download.
- Calculator, provider and study comparison, within-study model comparison, everyday water comparisons.
- Home page with a "guess first" chart.
