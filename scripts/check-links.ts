/** Checks that every source URL still answers. Run manually: npm run check:links */
import { loadDataset } from "../src/data/index";

const { sources } = loadDataset();
let bad = 0;
for (const s of sources) {
  try {
    const res = await fetch(s.url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(20000) });
    const ok = res.status < 400;
    if (!ok) bad++;
    console.log(`${ok ? "ok " : "BAD"} ${res.status} ${s.id} ${s.url}`);
  } catch (e) {
    bad++;
    console.log(`ERR ${s.id} ${s.url} ${(e as Error).message}`);
  }
}
process.exit(bad ? 1 : 0);
