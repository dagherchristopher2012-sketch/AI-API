import type { Metadata } from "next";
import { InDevelopment } from "@/components/InDevelopment";
export const metadata: Metadata = { title: "Explore" };
export default function Page() {
  return (
    <InDevelopment
      eyebrow="Explore"
      title="The same litre, different places"
      lead="Water consumed in a water-stressed region can have greater local consequences than the same amount somewhere with plenty."
      stage="Stage 4"
      planned={[
        "A map of publicly disclosed data-centre locations over WRI Aqueduct baseline water stress (CC BY 4.0).",
        "A scarcity simulator comparing identical volumes across regions, cooling approaches and water sources, using sourced indicators only — no invented impact score.",
        "We will never suggest that your request was processed at a particular data centre.",
      ]}
    />
  );
}
