# Changelog

## Glow and water ripples everywhere (16 December 2026)

- The glow-on-hover is now a `glow` class, added to the main boxes on every page (estimate, calculator form and result, Reduce cards, claim box, fold-outs). It sits in the components layer so layout utilities still win.
- Every button and button-style link sends water rings out from where it's pressed (`src/components/ui/ripple-listener.tsx`, one listener for the whole site). The WebGL water button stays on the two main actions, because browsers allow only about 16 WebGL canvases a page. Reduce waits 0.28 s after an answer so its ripple is seen.

## Impact counts (16 December 2026)

- New "Impact so far" section on the home page: how many people worked out their AI water use, chose a change on Reduce, and checked a claim, all time and this month, plus the three most-chosen changes once 10 people have chosen one.
- Anonymous by design: the page sends only the kind of event (`{"event":"estimate"}`), at most once a day per kind from a browser, and nothing from browsers that ask not to be tracked. The Worker keeps running totals only (`POST/GET /api/impact`, Durable Object `ImpactStats`, migration v2) and limits each visitor to 12 events a day. Claim checks are counted by the Worker itself.
- The section only appears when the AI service is reachable, so it never shows a placeholder number.

## AI picker and glow cards (16 December 2026)

- New AI picker with search, after the 21st.dev "AI Model Selector" (paceui) and "Model Picker" (chatcn), rewritten without new packages. Used on Home, Calculate and Reduce.
- Added Claude, Microsoft Copilot, Meta AI, Grok, DeepSeek and Perplexity. None has published a per-prompt water figure in our sources, so each uses the same published-studies range as "Another AI, or not sure", and the picker groups them under "No figure of its own".
- Glow cards (after the 21st.dev "Spotlight Card") in the site's water blues on Home, Calculate, Reduce and Fact-Check. Plain cards on touch screens and with reduced motion.

## Dataset 0.1.0 (15 December 2026)

- First release: 17 sources, 51 figures, 10 myth checks, 7 lessons, 14 quiz questions.
- Added a `qualifier` field so a figure the source gives as a bound ("over 200 mL") is shown as one.
- Added `solutions.json` (16 solutions), `water-stress.json` (WRI Aqueduct 4.0 baseline water stress for 189 countries and 8 US states) and `locations.json` (Li et al. Table 1, 18 data-centre locations).
- Corrected the WRI Aqueduct source against its technical note: baseline water stress compares total water *demand* (not withdrawals) with renewable supply. Added WRI's own caveats: the results are not validated, and the indicator has limited value at a local scale.

## Site

### New look (16 December 2026)

- Whole site redesigned in a light, friendly style after Simple Analytics and Featurebase (captured on 21st.dev; layout and motion only, our own words, numbers and colours). Space Grotesk replaces Libre Franklin; white cards, soft borders, pill buttons, a water-blue accent; light and dark themes kept.
- Home: a blue hero with a slowly moving light field (`src/components/ui/light-field.tsx`, our own WebGL; still under reduced motion, paused off screen), a two-tone headline, and the live estimate in a card that compares your year with a shower, a washing-machine load and a toilet flush, with a switch to include power-plant water where the provider publishes it. Then three evidence cards, a tour of the four tools with real previews, "what we do / what we don't", and a closing banner.
- The 3D droplet hero (`droplet.ts`, `WaterHero.tsx`) is removed. Reduce questions moved to `src/lib/reduce-questions.ts`.
- Calculate, Reduce, Fact-Check and Sources use the same cards, two-tone page titles and folding sections.

### Cleaner design (16 December 2026)

- Home hero: the live estimate now sits beside a 3D water droplet, in the spirit of the 21st.dev Spline robot hero but drawn by our own WebGL shader (`src/components/home/droplet.ts`), under a light beam (21st.dev "Spotlight" by Aceternity UI). The drop leans toward the pointer, grows with your yearly water and sends ripples across the pool when the number changes or you click it. One still frame under reduced motion. Runs entirely on the site: no outside requests.
- Reduce is now one question at a time (five plain-language questions), ending in one clear change with its saving in % and litres a year and an "I’ll try this" button. Other suggestions and the method sit underneath, the method folded away. Replaces the slider form (`Optimizer.tsx`); the calculation (`lib/optimize.ts`, `lib/coach.ts`) is unchanged.
- Water ripple buttons (21st.dev "Water Ripple Button", MIT, in `src/components/ui/waterripplebutton.tsx`) for the two main actions: "Check this claim" and Reduce's "I’ll try this". Pressing one sends ripples through it; it uses the site font and follows the light or dark theme, a soft glow replaces the motion under reduced motion, and plain buttons show where WebGL is missing.
- Less on every page: Calculate drops the direct-use chart and folds "why numbers differ" away; Fact-Check puts the claim box first and drops the verdict filters; Sources keeps search and "reported by", with the six distinctions folded away.
- New `src/components/ui` folder (shadcn convention) with `splite.tsx`, `spotlight.tsx` and `card.tsx`, plus `cn()` in `src/lib/utils.ts`. New dependencies: clsx, tailwind-merge, and @splinetool/runtime + @splinetool/react-spline for `splite.tsx` (not used on any page yet; a Spline scene would need the hosts noted in `scripts/write-headers.ts`).
- Report-style pages throughout: no boxed cards or tinted panels; claims, sources and tips are ruled rows. Choices use a small square mark, sliders a thin line with a square handle, inputs a single underline.
- Sources are named the way people cite them ("Google, 2025", "Li et al., 2025") instead of codes like [LI-2025].
- Verdicts are a coloured icon next to the word in ink, not a coloured badge. The amber "partially supported" colour no longer looks muddy.
- Charts draw in row by row the first time they scroll into view (still under reduced motion).
- Links in the footer, header and home page are at least 44px tall for touch.
- Browser tab title is plain ("AI Water Guide: how much water your AI use takes") instead of the tagline.
- Cut to what people need: removed the Learn, Explore and Solutions pages and the model-energy comparison. Their data files stay in `data/` and still validate. The Worker's `/api/learn` endpoint is now unused.
- Removed every choice with no data: Anthropic Claude (no published figure) is gone from the calculator and charts ("Another AI, or not sure" covers it), and the calculator and Reduce page only offer the uses and water boundaries a provider has figures for.
- New look: UI type 1 "Report" (warm paper, ink, Libre Franklin, square corners) with a type 3 home hero: a live estimate beside a 3D water droplet that reacts to the number and the pointer.
- Volumes stay in litres up to 100,000 L (was m³ from 1,000 L).

- Home page cut to three parts: the tagline with two buttons, the "guess first" question, and three short ideas.
- Main menu cut to five links (Calculate, Optimize, Fact-Check, Learn, Research). Explore and Solutions are in the footer and linked from Calculate, Optimize and the home page.
- Removed the small uppercase labels above page titles. Labels and tags now use sentence case. Shorter footer.
- Solutions: the evidence-label key is now a collapsible line.
- Calculate: the product water footprint chart now includes AI for scale (Mistral's lifecycle figure per reply, and our estimate for a year at 20 replies a day).
- AI Worker: `npm run setup:ai` (or `Set up AI key.command`) deploys it and saves the Anthropic key to Cloudflare. `/api/health` now reports `keySet`.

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
