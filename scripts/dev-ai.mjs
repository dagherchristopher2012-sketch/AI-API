#!/usr/bin/env node
// Run the whole site on this computer with the AI claim checker working:
//   npm run dev:ai
// The first time, it asks for your Anthropic API key with hidden typing and saves it to worker/.dev.vars,
// a file Git ignores, readable only by you. Then it starts the AI service (port 8787) and the site (port 3000).
// To change the key: npm run dev:ai -- --new-key. Press Ctrl+C to stop both.

import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const workerDir = join(root, "worker");
const varsFile = join(workerDir, ".dev.vars");
const win = process.platform === "win32";
const bold = (s) => `\x1b[1m${s}\x1b[0m`;

function hasKey() {
  if (!existsSync(varsFile)) return false;
  return /^ANTHROPIC_API_KEY=\S+/m.test(readFileSync(varsFile, "utf8"));
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = (s) => {
      if (!muted) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer.trim());
    });
    muted = true;
  });
}

async function saveKey() {
  console.log(bold("\nPaste your Anthropic API key and press Enter."));
  console.log("Nothing will appear while you paste. That is normal: the key is hidden.");
  for (;;) {
    const key = await askHidden("Key: ");
    if (/^sk-ant-\S{10,}$/.test(key)) {
      // Keep any other lines (for example ANTHROPIC_BASE_URL) and replace only the key.
      const rest = existsSync(varsFile)
        ? readFileSync(varsFile, "utf8").split("\n").filter((l) => l.trim() && !l.startsWith("ANTHROPIC_API_KEY="))
        : [];
      writeFileSync(varsFile, [`ANTHROPIC_API_KEY=${key}`, ...rest].join("\n") + "\n", { mode: 0o600 });
      chmodSync(varsFile, 0o600);
      console.log("Saved to worker/.dev.vars (ignored by Git, only you can read it).");
      return;
    }
    console.log("That doesn't look like an Anthropic key (it should start with sk-ant-). Try again, or press Ctrl+C to stop.");
  }
}

for (const dir of [root, workerDir]) {
  if (!existsSync(join(dir, "node_modules"))) {
    console.log(bold(`Installing tools in ${dir === root ? "the project" : "worker"} (one time)...`));
    if (spawnSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: dir, stdio: "inherit", shell: win }).status !== 0) process.exit(1);
  }
}

if (process.argv.includes("--new-key") || !hasKey()) await saveKey();
else console.log(bold("Using the key saved in worker/.dev.vars.") + " To change it: npm run dev:ai -- --new-key");

const kids = [
  spawn("npx", ["wrangler", "dev", "--port", "8787"], { cwd: workerDir, stdio: "inherit", shell: win }),
  spawn("npx", ["next", "dev", "-p", "3000"], {
    cwd: root,
    stdio: "inherit",
    shell: win,
    env: { ...process.env, NEXT_PUBLIC_API_URL: "http://localhost:8787" },
  }),
];
console.log(bold("\nStarting. Open http://localhost:3000/fact-check/ and try \"Check your own claim\". Ctrl+C stops both.\n"));

const stop = () => {
  for (const k of kids) if (!k.killed) k.kill("SIGINT");
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
for (const k of kids) k.on("exit", stop);
