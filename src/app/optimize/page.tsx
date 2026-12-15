import type { Metadata } from "next";
import { InDevelopment } from "@/components/InDevelopment";
export const metadata: Metadata = { title: "Optimize" };
export default function Page() {
  return (
    <InDevelopment
      eyebrow="Optimize"
      title="Keep the usefulness, lose the waste"
      lead="See how small changes in how you use AI could change your estimated water footprint, without giving up what it helps you do."
      stage="Stage 3, next increment"
      planned={[
        "The AI Water Optimizer: your current and optimised estimate side by side, with the percentage and annual difference, always labelled as estimates.",
        "Scenarios: fewer repeated requests and regenerations, right-sized models, shorter responses where long ones aren't needed, reusing answers.",
        "A rule-based sustainability coach that ranks suggestions by practicality, likely benefit and disruption to your work.",
      ]}
    />
  );
}
