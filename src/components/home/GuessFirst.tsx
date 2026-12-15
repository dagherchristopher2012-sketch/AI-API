"use client";
import { useId, useState } from "react";
import Link from "next/link";
import { PerPromptChart, type ChartRow } from "@/components/charts/PerPromptChart";

const GUESSES = [
  { id: "drops", label: "A few drops", hint: "under 1 mL", ml: 0.3 },
  { id: "spoon", label: "A teaspoon", hint: "about 5 mL", ml: 5 },
  { id: "glass", label: "A glass", hint: "about 250 mL", ml: 250 },
  { id: "bottle", label: "A bottle", hint: "about 500 mL", ml: 500 },
] as const;

/** Step 1 of the learning path: commit to a guess, then see the evidence. Nothing is stored. */
export function GuessFirst({ rows, highestMl }: { rows: ChartRow[]; highestMl: number }) {
  const uid = useId();
  const [guess, setGuess] = useState<(typeof GUESSES)[number] | null>(null);

  return (
    <div className="rounded-xl border border-border bg-accent-tint p-5 md:p-8">
      <p className="label-mono text-accent-text">Step 1 · Guess</p>
      <fieldset className="mt-3">
        <legend className="heading-2 max-w-[28ch]">How much water do you think one AI text prompt uses?</legend>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {GUESSES.map((g) => (
            <label
              key={g.id}
              className="flex min-h-11 cursor-pointer flex-col rounded-lg border border-border-strong bg-surface p-4 hover:bg-surface-alt has-[:checked]:border-2 has-[:checked]:border-accent has-[:checked]:p-[15px] has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
            >
              <input type="radio" name={`${uid}-g`} className="sr-only" checked={guess?.id === g.id} onChange={() => setGuess(g)} />
              <span className="font-bold">{g.label}</span>
              <span className="text-[16px] text-ink-secondary">{g.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite">
        {guess && (
          <div className="mt-8 rounded-lg bg-surface p-4 md:p-6">
            <h3 className="heading-3">Here is what has been published</h3>
            <p className="mt-2 measure text-ink-secondary">
              {guess.ml >= 250
                ? `Your guess is above every figure on this chart, even those that count power-plant water or manufacturing. The highest per-prompt estimate we know of is over ${highestMl} mL, for one long reasoning query on a single provider's servers. Glass-sized figures usually come from older studies, or from treating a figure for a whole conversation as one prompt.`
                : guess.ml >= 5
                  ? "Your guess sits between the figures. Water at the data centre alone is usually below 1 mL; counting power plants or manufacturing brings it closer to your guess."
                  : "Close for water at the data centre itself. Counting the water used to make the electricity, or to make the hardware, brings the figure up."}{" "}
              The answer depends on which water you count.
            </p>
            <div className="mt-6">
              <PerPromptChart title="Published water per prompt, with your guess" rows={rows} guessMl={guess.ml} />
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link className="btn btn-primary" href="/calculate/">
                Estimate my footprint
              </Link>
              <Link className="btn btn-secondary" href="/calculate/#compare">
                Why the numbers differ
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
