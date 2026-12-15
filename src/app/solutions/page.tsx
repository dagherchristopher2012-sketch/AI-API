import type { Metadata } from "next";
import { InDevelopment } from "@/components/InDevelopment";
export const metadata: Metadata = { title: "Solutions" };
export default function Page() {
  return (
    <InDevelopment
      eyebrow="Solutions"
      title="What actually helps"
      lead="Practical steps for individuals, schools, businesses and AI companies, each marked as proven, emerging or theoretical."
      stage="Stage 4"
      planned={[
        "Individuals: efficient habits that keep the benefits of AI.",
        "Schools: AI literacy and sustainable technology in the classroom.",
        "Businesses: procurement questions and transparency to ask for.",
        "AI companies: cooling, siting, efficiency and disclosure, with the evidence for each.",
      ]}
    />
  );
}
