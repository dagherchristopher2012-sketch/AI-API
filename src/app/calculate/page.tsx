import type { Metadata } from "next";
import Link from "next/link";
import { figures, getFigure } from "@/data";
import { getCalculatorData, LITRES_PER_US_GALLON } from "@/data/calculator";
import { PageIntro } from "@/components/PageIntro";
import { Calculator } from "@/components/calculator/Calculator";
import { PerPromptChart, type ChartRow } from "@/components/charts/PerPromptChart";
import { ScaleChart, type ScaleRow } from "@/components/charts/ScaleChart";
import { EnergyBars, type EnergyRow } from "@/components/charts/EnergyBars";

export const metadata: Metadata = {
  title: "Calculate your AI water footprint",
  description: "Estimate the water behind your AI use, see how published figures compare, and put the numbers next to everyday water use.",
};

const v = (id: string) => getFigure(id).value!;

function providerRows(): ChartRow[] {
  const li = getFigure("LI-2025-GPT3-LOCATIONS");
  return [
    { id: "g", label: "Google · Gemini (median)", boundary: "on-site", value: v("GOOGLE-2025-WATER-MEDIAN"), sourceId: "GOOGLE-2025", detail: "Median Gemini Apps text prompt, May 2025. Company-reported." },
    { id: "o1", label: "OpenAI · ChatGPT (median)", boundary: "on-site", value: v("OPENAI-2026-ONSITE-MEDIAN"), sourceId: "OPENAI-2026", detail: "Median ChatGPT or Codex query, July 2026. Company-reported." },
    { id: "o2", label: "OpenAI · ChatGPT (average)", boundary: "on-site", value: v("OPENAI-2026-ONSITE-MEAN"), sourceId: "OPENAI-2026", detail: "Average query, which includes long, demanding jobs. Company-reported." },
    { id: "o3", label: "OpenAI · with power plants (avg.)", boundary: "on-site-plus-electricity", value: v("OPENAI-2026-ONSITE-MEAN") + v("OPENAI-2026-ELECWATER-MEAN"), sourceId: "OPENAI-2026", detail: "Our sum of OpenAI's average on-site water (0.97 mL) and average power-plant water at US sites (11 mL)." },
    { id: "li", label: "Li et al. · GPT-3 (2023)", boundary: "on-site-plus-electricity", low: li.low, high: li.high, sourceId: "LI-2025", detail: "Modelled for GPT-3 across Microsoft data-centre locations, from Ireland to Washington state. Independent preprint." },
    { id: "m", label: "Mistral · Le Chat", boundary: "lifecycle", value: v("MISTRAL-2025-RESPONSE"), sourceId: "MISTRAL-2025", detail: "One 400-token response, full lifecycle including hardware manufacturing. Company-reported." },
    { id: "a", label: "Anthropic · Claude", detail: "No per-prompt water or energy figure found (last checked 15 Dec 2026)." },
  ];
}

function energyRows(): EnergyRow[] {
  return figures
    .filter((f) => f.sourceId === "JEGHAM-2025" && f.metric === "energy")
    .map((f) => ({ id: f.id, model: f.model!, provider: f.provider!, wh: f.value!, low: f.low!, high: f.high! }));
}

function directRows(): ScaleRow[] {
  const gal = (id: string) => v(id) * LITRES_PER_US_GALLON * 1000;
  return [
    { id: "google", label: "One Gemini prompt (on-site)", ml: v("GOOGLE-2025-WATER-MEDIAN"), detail: "Google's median text prompt.", sourceId: "GOOGLE-2025" },
    { id: "mistral", label: "One Le Chat response (lifecycle)", ml: v("MISTRAL-2025-RESPONSE"), detail: "Mistral's 400-token response, full lifecycle.", sourceId: "MISTRAL-2025" },
    { id: "glass", label: "A glass of water", ml: 250, detail: "A 250 mL glass, as a unit of size." },
    { id: "flush", label: "An efficient toilet flush", ml: gal("EPA-TOILET-WATERSENSE"), detail: "WaterSense toilet, 1.28 US gallons per flush.", sourceId: "EPA-WATERSENSE-TOILETS" },
    { id: "washer", label: "An efficient washing-machine load", ml: gal("ENERGYSTAR-WASHER-LOAD"), detail: "ENERGY STAR full-size washer, 14 US gallons per load.", sourceId: "ENERGYSTAR-WASHERS" },
    { id: "shower", label: "An eight-minute shower", ml: gal("EPA-SHOWER"), detail: "Average US shower: about eight minutes, more than 16 US gallons.", sourceId: "EPA-WATERSENSE-SHOWER" },
  ];
}

function footprintRows(): ScaleRow[] {
  const L = 1000;
  const coffeeBluePerCup = v("WFN-COFFEE-BLUE") * 0.007; // 139 L per kg × 7 g per cup
  return [
    { id: "tea", label: "A cup of tea", ml: v("WFN-TEA-CUP") * L, detail: "3 g of black tea. Global average footprint, mostly rain-fed.", sourceId: "WFN-2010-CROPS" },
    { id: "coffee", label: "A cup of coffee", ml: v("WFN-COFFEE-CUP") * L, part: { ml: coffeeBluePerCup * L, label: "blue water" }, detail: "7 g of roasted coffee. Blue water about 1 L (our calculation from the per-tonne figure).", sourceId: "WFN-2010-CROPS" },
    { id: "bread", label: "1 kg of wheat bread", ml: v("WFN-BREAD-KG") * L, part: { ml: v("WFN-BREAD-BLUE") * L, label: "blue water" }, detail: `Global average; ${v("WFN-BREAD-BLUE").toLocaleString("en-GB")} L of it is blue water.`, sourceId: "WFN-2010-CROPS" },
    { id: "burger", label: "A 150 g beef burger", ml: v("WFN-BURGER") * L, detail: "Global average including packaging; the blue share is not given as a number.", sourceId: "WFN-2011-SOY" },
    { id: "tshirt", label: "A cotton T-shirt", ml: v("WFN-TSHIRT") * L, part: { ml: v("WFN-TSHIRT-BLUE") * L, label: "blue water" }, detail: `250 g of cotton; ${v("WFN-TSHIRT-BLUE").toLocaleString("en-GB")} L of it is blue water (irrigation).`, sourceId: "WFN-2005-COTTON" },
    { id: "beef", label: "1 kg of beef", ml: v("WFN-BEEF-KG") * L, part: { ml: v("WFN-BEEF-BLUE") * L, label: "blue water" }, detail: `Global average; ${v("WFN-BEEF-BLUE").toLocaleString("en-GB")} L of it is blue water.`, sourceId: "WFN-2010-ANIMAL" },
  ];
}

export default function CalculatePage() {
  const data = getCalculatorData();
  return (
    <>
      <PageIntro
        eyebrow="Calculate"
        title="Estimate your AI water footprint"
        lead="Answer four questions. Your estimate updates instantly, shows its range and tells you exactly which published figures it comes from. Nothing you enter leaves your browser."
      />

      <section className="container-page py-12" aria-label="Calculator">
        <Calculator data={data} />
      </section>

      <section id="compare" className="border-t border-border bg-surface-alt" aria-labelledby="compare-h">
        <div className="container-page grid gap-10 py-14">
          <div className="measure">
            <p className="label-mono text-ink-muted">Compare models</p>
            <h2 id="compare-h" className="heading-2 mt-2">Why the published numbers differ by more than 10,000 times</h2>
            <p className="mt-3 text-ink-secondary">
              Each company and study counts different water, for different prompts, in different years. Put side by side, the gap is mostly about what was
              measured, not which AI is “greener”. So we show them on one scale, coloured by what they count, and we don't rank them.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-surface-raised p-4 md:p-6">
            <h3 className="heading-3 mb-4">What providers and studies report, per prompt</h3>
            <PerPromptChart title="Published water per prompt" rows={providerRows()} />
          </div>

          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr] lg:items-start">
            <div className="measure">
              <h3 className="heading-3">Where a fair comparison is possible</h3>
              <p className="mt-3 text-ink-secondary">
                Models can only be ranked when they are measured the same way. One independent study, Jegham et al., estimated the energy of many models
                with a single method. Within that study the ordering means something, even though the absolute numbers are modelled rather than measured.
              </p>
              <p className="mt-3 text-ink-secondary">
                It reports energy, not water. Water rises with energy, but by how much depends on the data centre and the grid, which the study had to assume.
              </p>
              <ul className="mt-4 grid gap-1 text-[16px] text-ink-secondary">
                <li>· Reasoning models such as o3 use more energy per answer.</li>
                <li>· Smaller models such as GPT-4.1 nano use the least.</li>
                <li>· The same model can differ several-fold between hosts.</li>
              </ul>
            </div>
            <div className="rounded-xl border border-border bg-surface-raised p-4 md:p-6">
              <h4 className="heading-4 mb-3">Energy per short prompt (100 tokens in, 300 out)</h4>
              <EnergyBars
                rows={energyRows()}
                sourceNote="Jegham et al. 2025 (preprint, modelled), Table 4. Bars are means; whiskers show ±1 standard deviation. Models available in 2025 only."
              />
              <p className="mt-3 text-[16px]">
                <Link href="/research/#JEGHAM-2025">About this study and its limitations</Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="everyday-water" className="container-page grid gap-10 py-14" aria-labelledby="everyday-h">
        <div className="measure">
          <p className="label-mono text-ink-muted">Real-world comparisons</p>
          <h2 id="everyday-h" className="heading-2 mt-2">Next to the water you already use</h2>
          <p className="mt-3 text-ink-secondary">
            Two different kinds of number, kept apart on purpose. Direct use is water from a tap or appliance. A product footprint counts every drop along a
            supply chain, including rain falling on fields. Setting an AI prompt against a burger's footprint would compare different things.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface-raised p-4 md:p-6">
          <h3 className="heading-3">Direct water use</h3>
          <p className="mt-1 mb-4 text-[16px] text-ink-secondary">
            Comparable in volume. One difference remains: household water is mostly returned to the sewer and treated, while data-centre figures count water
            that evaporates.
          </p>
          <ScaleChart title="Direct water use" seriesLabel="Water per use" rows={directRows()} />
        </div>

        <div className="rounded-xl border border-border bg-surface-raised p-4 md:p-6">
          <h3 className="heading-3">Product water footprints (not directly comparable)</h3>
          <p className="mt-1 mb-4 text-[16px] text-ink-secondary">
            Full supply-chain footprints from the Water Footprint Network. Most is green water (rain used by crops). The purple dot marks blue water, taken from
            rivers and aquifers for irrigation, which is the part closest to what data centres consume.
          </p>
          <ScaleChart title="Product water footprints" seriesLabel="Total footprint" partLabel="Blue water" rows={footprintRows()} />
          <p className="mt-3 text-[14px] text-ink-muted">Global averages for 1996–2005 (T-shirt: 1997–2001). Footprints vary widely by country and farm.</p>
        </div>
      </section>
    </>
  );
}
