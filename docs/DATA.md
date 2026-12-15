# Maintaining the research dataset

The research dataset in `data/` is the single source of truth for every number on the site. The calculator, comparisons, myth checks and (later) the fact-checker read only from it. Nothing numeric is hard-coded in page components.

## Files

| File | What it holds |
|---|---|
| `data/sources.json` | One entry per document: title, authors, date, URL, evidence type, who reported it, key findings, limitations, last-verified date. |
| `data/figures.json` | One entry per number we use: value or range, unit, what it is "per", boundary, phase, method, a verbatim quote and where it appears in the source. |
| `data/myths.json` | Myth vs Reality entries, each citing figures or sources by ID. |
| `data/lessons.json` | Learn section lessons, one per concept, optionally citing a key figure. |
| `data/quiz.json` | Paired quiz questions: exactly one in form A and one in form B per concept. |
| `data/solutions.json` | Solutions hub entries: audience, status (proven / emerging / theoretical) with the reason, actions, trade-offs, and evidence as a verbatim source quote or a figure ID. |
| `data/water-stress.json` | WRI Aqueduct 4.0 baseline water stress category (0–4, or null for no data) for each country and for the US states in `locations.json`. |
| `data/locations.json` | Li et al. Table 1: water per GPT-3 request at 18 Microsoft data-centre locations, split on-site / off-site, with the verbatim row. |
| `public/data/geo/world-110m.json` | Map outline: Natural Earth 1:110m countries, projected to Equal Earth. Regenerate with `python3 scripts/geo/build_world_paths.py <ne_110m_admin_0_countries.geojson>`. |
| `data/meta.json` | Dataset version, last update and next review date. |

How figures become estimates is code, not data, so that it can be type-checked and tested:

- `src/data/calculator.ts`: per-provider, per-boundary per-prompt estimates;
- `src/data/optimizer.ts`: the model-switch saving range.

Both read figure values by ID and never contain raw numbers.

The schema is defined in `src/data/schema.ts`. `npm run validate:data` runs before every build. The build fails if:

- a field is missing;
- a figure has neither a value nor a range;
- an ID is duplicated;
- anything cites a source or figure that does not exist;
- a quiz concept lacks its lesson or its form A / form B question;
- a solution cites a missing source or figure;
- a location names an unknown water-stress region, or its on-site and off-site water do not add up to its total.

## Rules

1. **Read the primary document.** Record what the original says, quoted word for word, with the page or section. Search snippets, news articles and other websites' summaries are not sources. If only a secondary account is available, set `"verification": "secondary"`; the entry is then shown with a warning and must not be used in calculations.
2. **Record the boundary honestly.** These are not interchangeable:
   - `on-site` (data-centre water)
   - `on-site-plus-electricity` (adds power-plant water)
   - `lifecycle` (adds manufacturing)
   - `product-lifecycle` (a Water Footprint Network style footprint, including rain-fed farming)

   If the source is ambiguous, say so in `notes` and choose the narrower boundary.
3. **Consumption is not withdrawal.** Use `metric` to say which.
4. **Do not round up precision.** Store the number as the source gives it. The UI rounds to two significant figures.
5. **Company figures are labelled as company-reported.** Being reviewed by a third party is noted in `review`; it is not the same as being audited.
6. **Date everything.** Set `lastVerified` to the day you re-read the source.

## Adding a source

1. Add the source to `data/sources.json` with a new UPPER-KEBAB `id` (e.g. `ACME-2027`).
2. Add each number you use to `data/figures.json`, with `sourceId` pointing to it.
3. If the calculator should use it, reference the figure ID from `src/data/calculator.ts`.
4. Run `npm run validate:data` and `npm test`.
5. Bump `data/meta.json` `version`: patch for corrections, minor for new sources, major for method changes. Note the change in `docs/CHANGELOG.md`.

## Quarterly review

AI water disclosures change quickly. Every quarter (the next date is in `data/meta.json`):

1. Run `npm run check:links` and fix any link that has moved.
2. Re-read each company source for revisions, and search for new disclosures from the main providers.
3. Update `lastVerified`, `updated` and `nextReviewDue`.
4. Check whether WRI has released a newer Aqueduct version. The country categories come from the "baseline, annual, total demand" rows of WRI's country rankings file; keep the category, not the raw score, and never mix versions on one map.

## Writing myths, lessons and quiz questions

- Every number in the prose must come from a figure the entry cites. If you do arithmetic on figures (a ratio, a sum), say "our arithmetic".
- A verdict describes the claim as people usually state it. If the evidence is thin, use `insufficient-evidence` rather than leaning either way.
- Quiz forms A and B must test the same idea at a similar difficulty. Options are shuffled per question in the UI, so author them in any order.
