import type { LongReplies, Task } from "@/lib/coach";

/** What each answer means for the coach. Plain words in, rough shares out; the method section says how. */
export interface Answers {
  regenShare: number;
  repeatShare: number;
  reasoningShare: number;
  longReplies: LongReplies;
  tasks: Task[];
  heavyJobs: boolean;
}

export interface Question {
  title: string;
  hint?: string;
  answers: { label: string; apply: Partial<Answers> }[];
}

export const QUESTIONS: Question[] = [
  {
    title: "When an AI answer isn’t quite right, what do you usually do?",
    answers: [
      { label: "Tell it what to fix", apply: { regenShare: 0 } },
      { label: "Press “try again” once or twice", apply: { regenShare: 0.1 } },
      { label: "Press “try again” until I like it", apply: { regenShare: 0.25 } },
    ],
  },
  {
    title: "Do you ask AI for things you’ve already asked it before?",
    hint: "For example the same email template, recipe or explanation.",
    answers: [
      { label: "Rarely", apply: { repeatShare: 0 } },
      { label: "Sometimes", apply: { repeatShare: 0.1 } },
      { label: "Often", apply: { repeatShare: 0.25 } },
    ],
  },
  {
    title: "Do you use a “thinking” or “reasoning” mode for quick questions?",
    hint: "These are options like “Think longer” or “Deep think”, or models such as o3. If you’re not sure, you probably don’t.",
    answers: [
      { label: "No, or I’m not sure", apply: { reasoningShare: 0 } },
      { label: "Sometimes", apply: { reasoningShare: 0.2 } },
      { label: "Most of the time", apply: { reasoningShare: 0.5 } },
    ],
  },
  {
    title: "Are AI answers often longer than you need?",
    answers: [
      { label: "Rarely", apply: { longReplies: "rarely" } },
      { label: "Sometimes", apply: { longReplies: "sometimes" } },
      { label: "Often", apply: { longReplies: "often" } },
    ],
  },
  {
    title: "What do you mostly use AI for?",
    answers: [
      { label: "Everyday questions and writing", apply: { tasks: ["writing", "questions"], heavyJobs: false } },
      { label: "Coding or long documents", apply: { tasks: ["coding", "documents"], heavyJobs: true } },
      { label: "Making images", apply: { tasks: ["images"], heavyJobs: false } },
    ],
  },
];

