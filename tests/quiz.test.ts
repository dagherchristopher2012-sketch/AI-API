import { describe, expect, it } from "vitest";
import { assignFirstForm, conceptChanges, optionOrder, scoreOf, type Item } from "@/lib/quiz";
import { quiz } from "@/data/learn";

describe("quiz engine", () => {
  it("assigns both forms first, about half the time each", () => {
    let a = 0;
    for (let i = 0; i < 2000; i++) if (assignFirstForm() === "A") a++;
    expect(a).toBeGreaterThan(850);
    expect(a).toBeLessThan(1150);
  });
  it("shuffles options stably and as a permutation", () => {
    const o = optionOrder("Q-X", 4);
    expect([...o].sort()).toEqual([0, 1, 2, 3]);
    expect(optionOrder("Q-X", 4)).toEqual(o);
  });
  it("does not leave every correct answer in the same position", () => {
    const pos = quiz.map((q) => optionOrder(q.id, q.options.length).indexOf(q.answer));
    expect(new Set(pos).size).toBeGreaterThan(2);
  });
  it("scores and compares concepts", () => {
    const pre: Item[] = [{ id: "a1", concept: "C1", form: "A", options: ["x", "y", "z"], answer: 0 }, { id: "a2", concept: "C2", form: "A", options: ["x", "y", "z"], answer: 1 }];
    const post: Item[] = [{ id: "b1", concept: "C1", form: "B", options: ["x", "y", "z"], answer: 2 }, { id: "b2", concept: "C2", form: "B", options: ["x", "y", "z"], answer: 2 }];
    expect(scoreOf(pre, { a1: 0, a2: -1 })).toBe(1);
    expect(conceptChanges(pre, post, { a1: 0, a2: -1 }, { b1: 2, b2: 2 }).map((c) => c.change)).toEqual(["kept", "learned"]);
  });
  it("has the same concepts in both forms", () => {
    const a = quiz.filter((q) => q.form === "A").map((q) => q.concept).sort();
    const b = quiz.filter((q) => q.form === "B").map((q) => q.concept).sort();
    expect(a).toEqual(b);
  });
});
