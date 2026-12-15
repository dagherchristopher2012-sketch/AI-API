import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { Optimizer } from "@/components/optimizer/Optimizer";
import { getCalculatorData } from "@/data/calculator";
import { getSwitchSaving } from "@/data/optimizer";
import { figures } from "@/data";

export const metadata: Metadata = {
  title: "Optimize",
  description: "See how changing a few AI habits could change your estimated water footprint, with personalised, evidence-based suggestions.",
};

export default function Page() {
  const figureSource = Object.fromEntries(figures.map((f) => [f.id, f.sourceId]));
  return (
    <>
      <PageIntro
        eyebrow="Optimize"
        title="Use AI well, with less waste"
        lead="Try changing a few habits and see what it would do to your estimated footprint. The goal is getting the same value from AI with fewer wasted prompts, not giving it up."
      />
      <section className="container-page py-12">
        <Optimizer data={getCalculatorData()} sw={getSwitchSaving()} figureSource={figureSource} />
      </section>
    </>
  );
}
