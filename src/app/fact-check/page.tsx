import type { Metadata } from "next";
import { InDevelopment } from "@/components/InDevelopment";
export const metadata: Metadata = { title: "Fact-Check" };
export default function Page() {
  return (
    <InDevelopment
      eyebrow="Fact-Check"
      title="Heard a claim about AI and water?"
      lead="Check it against the evidence. Every verdict shows its sources, what is missing, and how sure we can be."
      stage="Myth Centre: Stage 3 · claim checker: Stage 4"
      planned={[
        "The Myth vs Reality Centre: common claims, each with a verdict (Supported, Partially supported, Misleading, Unsupported or Insufficient evidence), evidence, limitations and the date we last checked.",
        "An interactive claim checker that answers only from our verified research library, cites every source, and says “insufficient evidence” rather than guessing.",
      ]}
    />
  );
}
