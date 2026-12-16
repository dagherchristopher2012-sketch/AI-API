# Deploying AI Water Guide

The site is a static export (`out/`) and can go on any static host. These steps use Cloudflare's free plan, so the site and the optional Worker sit in one account.

Nothing here is deployed yet, and going public is the owner's decision.

## 1. Put the code on GitHub

Create a repository (private is fine) and push this project to it.

## 2. Static site on Cloudflare (free)

Cloudflare's current dashboard deploys the site as a Worker with static assets, configured by `wrangler.jsonc` at the root: **Workers & Pages → Create application → From Git repository**, project name `ai-water-guide`, build command `npm run build`, deploy command `npx wrangler deploy`. The API Worker's public address is set in `.env.production` (committed; not a secret). If you rename either Worker, update that file and `ALLOWED_ORIGINS` in `worker/wrangler.jsonc`. The older Pages flow below also works.

### Older Pages flow

1. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**, and pick the repository.
2. Build settings:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `out` |
| Environment variable `NODE_VERSION` | `22` |
| Environment variable `NEXT_PUBLIC_API_URL` | Leave unset until the Worker exists (step 3) |

3. Deploy. Every push to the main branch rebuilds the site.

The build validates the dataset first, so a broken data file stops a deploy instead of reaching visitors. It also writes `out/_headers` with security headers: a content security policy, nosniff, a referrer policy, a permissions policy, and long caching for hashed assets.

Check Cloudflare's current Free-plan limits when you sign up. At the time of writing, Pages Free does not charge for static traffic but limits builds per month. Do not add a payment method unless you decide to.

**Custom domain (optional):** Pages → your project → Custom domains.

## 3. Optional Worker: AI claim checker and shared learning results

See `docs/AI.md`.

- **Shared learning results:** work without an Anthropic key. Deploy the Worker with `AI_ENABLED` set to `"false"` to get them on their own.
- **AI claim checker:** needs the `ANTHROPIC_API_KEY` secret. Easiest: `npm run setup:ai` from the project root (or double-click `Set up AI key.command` on a Mac). It deploys the Worker and asks for the key with hidden typing.

After the Worker is deployed:
1. Set `ALLOWED_ORIGINS` in `worker/wrangler.jsonc` to the site's address and redeploy the Worker.
2. Set `NEXT_PUBLIC_API_URL` in the Pages settings to the Worker's address and redeploy the site. The content security policy then allows that address.

## 4. After launch

- Run `npm run check:links` monthly and follow the quarterly review in `docs/DATA.md`.
- Optional, privacy-friendly visitor counts: Cloudflare Web Analytics is cookieless and free. Turn it on in the Pages project only if you want visitor numbers, and mention it in the footer's privacy note.

## Running the production build locally

```bash
npm run build
```

```bash
npm start
```
