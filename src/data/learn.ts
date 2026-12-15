/**
 * Learn section content: lessons and paired quiz forms, validated like the research dataset.
 * Every figure or source a question cites must exist; every concept needs one question in
 * form A, one in form B, and a lesson.
 */
import { z } from "zod";
import quizJson from "@data/quiz.json";
import lessonsJson from "@data/lessons.json";
import { figures, sources } from "@/data";
import { LessonSchema, QuizItemSchema, type Lesson, type QuizItem } from "./schema";

export function loadLearn(raw: { quizJson: unknown; lessonsJson: unknown } = { quizJson, lessonsJson }) {
  const quiz = z.array(QuizItemSchema).parse(raw.quizJson);
  const lessons = z.array(LessonSchema).parse(raw.lessonsJson);
  const figureIds = new Set(figures.map((f) => f.id));
  const sourceIds = new Set(sources.map((s) => s.id));
  const errors: string[] = [];
  const concepts = new Set(lessons.map((l) => l.concept));
  if (concepts.size !== lessons.length) errors.push("duplicate lesson concept");
  for (const l of lessons) if (l.keyFigureId && !figureIds.has(l.keyFigureId)) errors.push(`lesson ${l.concept} cites missing figure ${l.keyFigureId}`);
  for (const q of quiz) {
    if (!concepts.has(q.concept)) errors.push(`question ${q.id} has no lesson for ${q.concept}`);
    for (const f of q.figureIds) if (!figureIds.has(f)) errors.push(`question ${q.id} cites missing figure ${f}`);
    for (const s of q.sourceIds) if (!sourceIds.has(s)) errors.push(`question ${q.id} cites missing source ${s}`);
  }
  for (const c of concepts)
    for (const form of ["A", "B"] as const) {
      const n = quiz.filter((q) => q.concept === c && q.form === form).length;
      if (n !== 1) errors.push(`concept ${c} has ${n} questions in form ${form} (needs exactly 1)`);
    }
  if (new Set(quiz.map((q) => q.id)).size !== quiz.length) errors.push("duplicate question id");
  if (errors.length) throw new Error("Learn content errors:\n" + errors.join("\n"));
  return { quiz, lessons };
}

const learn = loadLearn();
export const quiz: QuizItem[] = learn.quiz;
export const lessons: Lesson[] = learn.lessons;
