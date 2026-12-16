#!/usr/bin/env node
// One-step setup for the AI claim checker:
//   1. installs the Worker's tools (first run only)
//   2. signs in to Cloudflare in your browser (first run only)
//   3. deploys the AI Worker (ai-water-guide-api)
//   4. stores your Anthropic API key as a Cloudflare secret: the key already saved on this computer for local use
//      (worker/.dev.vars, from `npm run dev:ai`) if there is one, otherwise it asks with hidden typing.
//      `npm run setup:ai -- --new-key` always asks.
//   5. checks the live Worker can see the key
//
// The key goes straight to Cloudflare, from your keyboard or from .dev.vars. It is never printed, logged or committed.
// Run from the project root:  npm run setup:ai   (or double-click "Set up AI key.command" on a Mac)

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const workerDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const rootDir = join(workerDir, "..");
const win = process.platform === "win32";

const say = (msg) => console.log(`\n\x1b[1m${msg}\x1b[0m`);
const stop = (msg) => {
  console.error(`\n\x1b[31m${msg}\x1b[0m\n`);
  process.exit(1);
};
const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { cwd: workerDir, shell: win, stdio: "inherit", ...opts });

// Public address of the Worker, from .env.production (not a secret).
function apiUrl() {
  try {
    const line = readFileSync(join(rootDir, ".env.production"), "utf8").match(/^NEXT_PUBLIC_API_URL=(.+)$/m);
    return line ? line[1].trim().replace(/\/$/, "") : null;
  } catch {
    return null;
  }
}

say("AI claim checker setup");

// 1. Tools
if (!existsSync(join(workerDir, "node_modules", "wrangler"))) {
  say("Step 1 of 4: installing tools (one time, about a minute)...");
  if (run("npm", ["install", "--no-audit", "--no-fund"]).status !== 0) stop("Install failed. Check your internet connection and try again.");
} else say("Step 1 of 4: tools already installed.");

// 2. Cloudflare sign-in
const who = run("npx", ["wrangler", "whoami"], { stdio: "pipe", encoding: "utf8" });
if (who.status !== 0 || /not authenticated/i.test(`${who.stdout}${who.stderr}`)) {
  say("Step 2 of 4: a browser window will open. Sign in to Cloudflare and click Allow, then come back here.");
  if (run("npx", ["wrangler", "login"]).status !== 0) stop("Cloudflare sign-in did not finish. Run this again.");
} else say("Step 2 of 4: already signed in to Cloudflare.");

// 3. Deploy the Worker, so it exists before the secret is added
say("Step 3 of 4: deploying the AI Worker...");
if (run("npx", ["wrangler", "deploy"]).status !== 0) stop("Deploy failed. The error lines above say why.");

// 4. The key, straight to Cloudflare
function localKey() {
  if (process.argv.includes("--new-key")) return null;
  try {
    const m = readFileSync(join(workerDir, ".dev.vars"), "utf8").match(/^ANTHROPIC_API_KEY=(.+)$/m);
    const k = m ? m[1].trim().replace(/^["']|["']$/g, "") : "";
    return k.startsWith("sk-ant-") ? k : null;
  } catch {
    return null;
  }
}
const saved = localKey();
if (saved) {
  say("Step 4 of 4: using the key already saved on this computer (worker/.dev.vars).");
  const put = run("npx", ["wrangler", "secret", "put", "ANTHROPIC_API_KEY"], { input: `${saved}\n`, stdio: ["pipe", "inherit", "inherit"] });
  if (put.status !== 0) stop("The key was not saved. Run this again.");
} else {
  say("Step 4 of 4: paste your Anthropic API key (it starts with sk-ant-) and press Enter.");
  console.log("Nothing will appear while you paste. That is normal: the key is hidden.");
  if (run("npx", ["wrangler", "secret", "put", "ANTHROPIC_API_KEY"]).status !== 0) stop("The key was not saved. Run this again.");
}

// 5. Check
const url = apiUrl();
if (!url) stop("Key saved, but .env.production has no NEXT_PUBLIC_API_URL to check against.");
say("Checking the live Worker...");
let health = null;
for (let i = 0; i < 6 && !health?.keySet; i++) {
  if (i) await new Promise((r) => setTimeout(r, 5000));
  try {
    const res = await fetch(`${url}/api/health`, { cache: "no-store" });
    if (res.ok) health = await res.json();
  } catch {
    // Not reachable yet; try again.
  }
}
if (!health) stop(`Key saved, but ${url} did not answer. Wait a minute and open ${url}/api/health in a browser.`);
if (!health.keySet) stop("The Worker answered but does not see the key yet. Wait a minute and run this again.");
if (!health.ai) console.log("\nNote: AI_ENABLED is off in worker/wrangler.jsonc, so the checker stays switched off.");

say("Done. The AI claim checker is live.");
console.log("Test it: open the site, go to Fact-Check, then \"Check your own claim\".");
console.log("To change the key later, run this again. To remove it: cd worker && npx wrangler secret delete ANTHROPIC_API_KEY\n");
