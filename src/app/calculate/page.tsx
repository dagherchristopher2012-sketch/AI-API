import { GlowCard } from "@/components/ui/spotlight-card";
import type { Metadata } from "next";
import { getFigure } from "@/data";
import { getCalculatorData } from "@/data/calculator";
import { PageIntro } from "@/components/PageIntro";
import { OpenOnHash } from "@/components/OpenOnHash";
import { Calculator } from "@/components/calculator/Calculator";
import { PerPromptChart, type ChartRow } from "@/components/charts/PerPromptChart";
import { ScaleChart, type ScaleRow } from "@/components/charts/ScaleChart";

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
  ];
}

function footprintRows(): ScaleRow[] {
  const L = 1000;
  const coffeeBluePerCup = v("WFN-COFFEE-BLUE") * 0.007; // 139 L per kg × 7 g per cup
  const aiReply = v("MISTRAL-2025-RESPONSE");
  return [
    { id: "ai-reply", label: "One AI reply (lifecycle)", ml: aiReply, detail: "Mistral's 400-token Le Chat response, including making the hardware. Company-reported, modelled. It counts water consumed, so it is closer to blue water than to a full footprint.", sourceId: "MISTRAL-2025" },
    { id: "ai-year", label: "A year of AI, 20 replies a day", ml: aiReply * 20 * 365, detail: `Our calculation: Mistral's ${aiReply} mL per reply × 20 a day × 365 days. An estimate; real use and models vary.`, sourceId: "MISTRAL-2025" },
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
        title="Work out your water."
        quiet="Every figure is sourced."
        lead="Pick your AI and how often you use it. The estimate updates as you go and links every figure to its source. Nothing you enter leaves your browser."
      />

      <section className="container-page pb-12" aria-label="Calculator">
        <Calculator data={data} />
      </section>

      <section id="everyday-water" className="pb-24" aria-labelledby="everyday-h">
        <div className="container-page grid gap-8 pt-12">
          <div className="measure">
            <h2 id="everyday-h" className="two-tone text-[clamp(28px,3.2vw,40px)]">
              How AI compares
              <span>with everyday things.</span>
            </h2>
            <p className="mt-3 text-ink-secondary">
              The full water footprint of everyday products, with AI added for scale. These count every drop along a supply chain, including rain on
              fields, so treat them as a sense of scale, not a like-for-like comparison.
            </p>
          </div>
          <GlowCard className="p-6 md:p-8">
            <ScaleChart title="Product water footprints" seriesLabel="Total footprint" partLabel="Blue water" rows={footprintRows()} />
            <p className="mt-3 max-w-[80ch] text-[14px] text-ink-muted">
              Water Footprint Network global averages, 1996–2005 (T-shirt: 1997–2001). The second dot is blue water, taken from rivers and aquifers, the
              part closest to what data centres consume. The AI rows use Mistral’s lifecycle figure, the only one that, like a product footprint, includes
              making the hardware.
            </p>
          </GlowCard>

          <OpenOnHash id="compare" />
          <details id="compare" className="fold glow scroll-mt-24">
            <summary>
              Why do published numbers differ by more than 10,000 times?
            </summary>
            <div className="grid gap-6 pt-2">
              <p className="measure text-ink-secondary">
                Each company and study counts different water, for different prompts, in different years. The gap is mostly about what was measured, not
                which AI is “greener”, so we show them on one scale, coloured by what they count, without ranking them.
              </p>
              <PerPromptChart title="Published water per prompt" rows={providerRows()} />
            </div>
          </details>
        </div>
      </section>
    </>
  );
}
