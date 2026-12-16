import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { ReduceFlow } from "@/components/optimizer/ReduceFlow";
import { getCalculatorData } from "@/data/calculator";
import { getSwitchSaving } from "@/data/optimizer";
import { figures } from "@/data";

export const metadata: Metadata = {
  title: "Reduce",
  description: "Answer five quick questions and get one simple change that cuts the water your AI use takes.",
};

export default function Page() {
  const figureSource = Object.fromEntries(figures.map((f) => [f.id, f.sourceId]));
  return (
    <>
      <PageIntro
        title="Find your one change."
        quiet="Five quick questions."
        lead="Answer in plain words, then get one simple thing to do that cuts the water your AI use takes. Nothing you answer leaves this device."
      />
      <section className="container-page pb-24 pt-2">
        <ReduceFlow data={getCalculatorData()} sw={getSwitchSaving()} figureSource={figureSource} />
      </section>
    </>
  );
}
