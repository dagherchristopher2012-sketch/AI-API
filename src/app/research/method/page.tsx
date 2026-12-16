import type { Metadata } from "next";
import Link from "next/link";
import { getFigure } from "@/data";
import { ewif, getCalculatorData, LITRES_PER_US_GALLON, PROFILES } from "@/data/calculator";
import { PageIntro } from "@/components/PageIntro";
import { BOUNDARY_HELP, BOUNDARY_LABEL } from "@/components/Evidence";
import { CALC_BOUNDARIES } from "@/lib/calculator-types";
import { rangeText, roundSig } from "@/lib/format";
import { ScrollRegion } from "@/components/ScrollRegion";

export const metadata: Metadata = {
  title: "How the calculator works",
  description: "The method, formulas, assumptions and limits behind every estimate on this site.",
};

const BASIS = {
  reported: "Provider-reported",
  derived: "Our estimate from published figures",
  studies: "Range from studies",
  unavailable: "No published data",
} as const;

export default function MethodPage() {
  const data = getCalculatorData();
  const f = (id: string) => getFigure(id);
  return (
    <>
      <PageIntro
        title="How the calculator works."
        quiet="Every choice, set out."
        lead="The arithmetic is simple. The hard part is choosing figures honestly. This page sets out every choice we made, so you can check it or disagree with it."
      />
      <div className="container-page grid gap-12 py-12">
        <section className="measure" aria-labelledby="formula">
          <h2 id="formula" className="heading-2">
            The formula
          </h2>
          <p className="mt-3">Your yearly estimate is:</p>
          <p className="mt-3 border-y border-border py-3 text-[18px] font-medium">water per prompt × prompts per day × 365</p>
          <p className="mt-3 text-ink-secondary">
            A month is a year divided by twelve. Results are rounded to two significant figures, because none of the underlying figures is more precise than
            that. Everything runs in your browser, and nothing you enter is sent anywhere.
          </p>
        </section>

        <section className="measure" aria-labelledby="profiles">
          <h2 id="profiles" className="heading-2">
            Typical prompts versus a mixed workload
          </h2>
          <p className="mt-3 text-ink-secondary">
            Providers publish a <strong>median</strong> (the typical prompt: half use less, half use more) and sometimes an <strong>average</strong>. The two can
            be very different. OpenAI's average on-site water per query ({f("OPENAI-2026-ONSITE-MEAN").value} mL) is hundreds of times its median (
            {f("OPENAI-2026-ONSITE-MEDIAN").value} mL), because a few long, demanding jobs use far more. Rather than invent a multiplier for “long” answers, we
            map your choice onto these published statistics:
          </p>
          <ul className="mt-3 grid gap-2">
            {PROFILES.map((p) => (
              <li key={p.id}>
                <strong>{p.label}:</strong> {p.help}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-ink-secondary">Where a provider publishes only a median, we show no estimate for a mixed workload instead of guessing one.</p>
        </section>

        <section aria-labelledby="boundaries">
          <h2 id="boundaries" className="heading-2">
            The three boundaries
          </h2>
          <dl className="mt-4 grid gap-x-10 md:grid-cols-3">
            {CALC_BOUNDARIES.map((b) => (
              <div key={b} className="border-t border-border py-4">
                <dt className="heading-4">{BOUNDARY_LABEL[b]}</dt>
                <dd className="mt-1 text-ink-secondary">{BOUNDARY_HELP[b]}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="measure" aria-labelledby="ewif">
          <h2 id="ewif" className="heading-2">
            Water used to generate electricity
          </h2>
          <p className="mt-3 text-ink-secondary">
            When a provider publishes its energy per prompt but not its power-plant water, we estimate that water as energy multiplied by the water consumed
            per kWh of grid electricity. We take these factors from WRI's 2020 guidance, converting at {LITRES_PER_US_GALLON} litres per US gallon:
          </p>
          <ScrollRegion label="Grid water factors" className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-left text-[16px]">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">Role</th>
                <th scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">Grid</th>
                <th scope="col" className="label-mono py-2 font-medium text-ink-muted">L/kWh</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Low", "Texas (ERCOT), lowest US region", ewif.low],
                ["Central", "US national average", ewif.central],
                ["High", "Average of 47 countries, weighted by generation", ewif.high],
              ].map(([role, grid, val]) => (
                <tr key={role as string} className="border-b border-border">
                  <td className="py-2 pr-3 font-bold">{role}</td>
                  <td className="py-2 pr-3">{grid}</td>
                  <td className="py-2 font-mono tabular">{roundSig(val as number, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </ScrollRegion>
          <p className="mt-3 text-[16px] text-ink-secondary">
            We don't know which grids power a given provider's data centres, so the range is deliberately wide. These factors count evaporation from
            hydropower reservoirs, which some researchers dispute. <Link href="/research/#WRI-2020-ELECTRICITY">Source and limitations</Link>
          </p>
        </section>

        <section aria-labelledby="providers">
          <h2 id="providers" className="heading-2">
            Every estimate the calculator can show
          </h2>
          <p className="mt-3 measure text-ink-secondary">
            This table is generated from the same configuration the calculator uses.{" "}
            {data.providers
              .filter((p) => !p.published && p.id !== "other")
              .map((p) => p.name)
              .join(", ")}{" "}
            have no published per-prompt water figure in our sources, so they use the same range as “Another AI, or not sure”.
          </p>
          <ScrollRegion label="How each provider estimate is built" className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-[16px]">
              <thead>
                <tr className="border-b border-border">
                  {["AI", "Use", "Boundary", "Per prompt", "Basis", "How"].map((h) => (
                    <th key={h} scope="col" className="label-mono py-2 pr-3 font-medium text-ink-muted">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.providers.filter((p) => p.published || p.id === "other").flatMap((p) =>
                  PROFILES.flatMap((pr) =>
                    CALC_BOUNDARIES.map((b) => {
                      const e = p.estimates[pr.id][b];
                      return (
                        <tr key={`${p.id}-${pr.id}-${b}`} className="border-b border-border align-top">
                          <td className="py-2 pr-3 font-bold whitespace-nowrap">{p.name}</td>
                          <td className="py-2 pr-3">{pr.id === "everyday" ? "Typical" : "Mixed"}</td>
                          <td className="py-2 pr-3 whitespace-nowrap">{BOUNDARY_LABEL[b]}</td>
                          <td className="py-2 pr-3 font-mono tabular whitespace-nowrap">{e.ml ? rangeText(e.ml.low, e.ml.high) : "—"}</td>
                          <td className="py-2 pr-3">{BASIS[e.basis]}</td>
                          <td className="py-2 text-ink-secondary">{e.note}</td>
                        </tr>
                      );
                    }),
                  ),
                )}
              </tbody>
            </table>
          </ScrollRegion>
        </section>

        <section className="measure" aria-labelledby="limits">
          <h2 id="limits" className="heading-2">
            What this cannot tell you
          </h2>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-ink-secondary">
            <li>Which data centre answered your prompt. Nobody outside the provider knows, so we never suggest it.</li>
            <li>Model-specific water use. No provider publishes water per model, and we will not invent it.</li>
            <li>Training water, which is shared across every user of a model and is not included in per-prompt figures.</li>
            <li>Local impact. The same volume matters more in a water-stressed basin.</li>
            <li>Images, video and audio on their own. A measured study found generating an image uses far more energy than generating text, but no provider publishes water per image.</li>
            <li>Whether company figures are accurate. They are not independently audited, which is why we label them company-reported.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
