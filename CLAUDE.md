# Project notes for Claude

UI: light and friendly, after two sites captured on 21st.dev (see `.21st/design.json`): Simple Analytics for the base look
(near-white page, white cards with soft borders, pill buttons, chart card with a label pill on its edge, "what we do / don't" lists)
and Featurebase for the home hero and closing banner (a moving blue light field, `src/components/ui/light-field.tsx`; centred
two-tone headings; a tool tour with a framed preview). Tokens in `src/styles/tokens.css`, shared parts in `src/app/globals.css`,
one typeface (Space Grotesk, self-hosted). Water ripple buttons for the two main actions. Take structure from references, never
another company's brand, copy or logos.

Read `HANDOFF.md` first for the project's rules (sources for every number, free to run, no tracking, keys never in the repo).

## Working with the owner

- Run every command yourself: `npm run setup:ai`, `npm run dev:ai`, builds, tests, deploys. Never ask the owner to run
  something if you can run it. Hand over only what truly needs a person (clicking Allow on a sign-in page, pasting a secret
  into a hidden prompt), and keep it to one step.
- Keys still never pass through chat: they go into a hidden prompt or stay in `worker/.dev.vars`. Never read or print that file.
