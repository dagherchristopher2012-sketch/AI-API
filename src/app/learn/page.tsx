import type { Metadata } from "next";
import { PageIntro } from "@/components/PageIntro";
import { LearnFlow, type LessonView, type QuestionView } from "@/components/learn/LearnFlow";
import { CommunityResults } from "@/components/learn/CommunityResults";
import { lessons, quiz } from "@/data/learn";
import { getFigure } from "@/data";
import { figureValueText } from "@/lib/format";

export const metadata: Metadata = {
  title: "Learn",
  description: "Seven short lessons on AI and water, with a quick quiz before and a matched quiz after so you can see what you learned.",
};

export default function Page() {
  const lessonViews: LessonView[] = lessons.map((l) => {
    const f = l.keyFigureId ? getFigure(l.keyFigureId) : undefined;
    return {
      concept: l.concept,
      title: l.title,
      body: l.body,
      link: l.link,
      keyFigure: f && { valueText: figureValueText(f), label: f.label, sourceId: f.sourceId },
    };
  });
  const questions: QuestionView[] = quiz.map((q) => ({
    id: q.id,
    concept: q.concept,
    form: q.form,
    question: q.question,
    options: q.options,
    answer: q.answer,
    explanation: q.explanation,
    sourceIds: [...new Set([...q.sourceIds, ...q.figureIds.map((id) => getFigure(id).sourceId)])],
  }));
  return (
    <>
      <PageIntro
        eyebrow="Learn"
        title="Understand AI and water in five minutes"
        lead="Short lessons on the ideas behind the numbers, with a quick quiz before and a matched quiz after, so you can see what changed."
      />
      <section className="container-page py-12">
        <LearnFlow questions={questions} lessons={lessonViews} />
      </section>
      <CommunityResults titles={Object.fromEntries(lessons.map((l) => [l.concept, l.title]))} />
    </>
  );
}
