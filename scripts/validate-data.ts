/**
 * Validates the research dataset (schema + cross-references) and publishes an open copy
 * at public/data/dataset.json. Runs before every build; any error stops the build.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { loadDataset } from "../src/data/index";
import { loadLearn } from "../src/data/learn";
import { loadExplore } from "../src/data/explore";

try {
  const ds = loadDataset();
  mkdirSync("public/data", { recursive: true });
  writeFileSync(
    "public/data/dataset.json",
    JSON.stringify({ licence: "Dataset compiled by the project; each source keeps its own licence and copyright.", ...ds }, null, 2) + "\n",
  );
  const learn = loadLearn();
  console.log(`Learn content: ${learn.lessons.length} lessons, ${learn.quiz.length} questions — valid.`);
  const ex = loadExplore();
  console.log(`Explore/Solutions: ${ex.solutions.length} solutions, ${ex.waterStress.countries.length} countries, ${ex.locations.locations.length} locations — valid.`);
  const secondary = ds.sources.filter((s) => s.verification === "secondary").map((s) => s.id);
  console.log(`Dataset ${ds.meta.version}: ${ds.sources.length} sources, ${ds.figures.length} figures, ${ds.myths.length} myths — valid.`);
  if (secondary.length) console.warn(`Note: secondary-only sources (not used in calculations): ${secondary.join(", ")}`);
} catch (e) {
  console.error(String(e instanceof Error ? e.message : e));
  process.exit(1);
}
