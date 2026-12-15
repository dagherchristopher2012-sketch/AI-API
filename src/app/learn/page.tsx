import type { Metadata } from "next";
import { InDevelopment } from "@/components/InDevelopment";
export const metadata: Metadata = { title: "Learn" };
export default function Page() {
  return (
    <InDevelopment
      eyebrow="Learn"
      title="Understand it in ten minutes"
      lead="Short lessons and quizzes that show what you knew before and what you know after — no account needed."
      stage="Stage 3, later increment"
      planned={[
        "A short baseline quiz, interactive lessons, and a follow-up quiz using a matched but different set of questions to reduce practice effects.",
        "Explanations for every wrong answer, linked to sources.",
        "Anonymous, aggregated results only. Nothing that identifies you is stored.",
      ]}
    />
  );
}
