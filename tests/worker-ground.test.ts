import { describe, expect, it } from "vitest";
import { ground, GroundingError, numbersIn, systemPrompt, type ModelAnswerT } from "../worker/src/check";
import { normaliseClaim } from "../worker/src/claim";

const base: ModelAnswerT = {
  inScope: true,
  centralClaim: "Each prompt uses a bottle of water.",
  verdict: "misleading",
  summary: "Google reports 0.26 mL of on-site water for a median Gemini text prompt.",
  points: [{ kind: "fact", text: "Google reports 0.26 mL per median prompt.", figureIds: ["GOOGLE-2025-WATER-MEDIAN"] }],
  missingContext: ["Which water is counted."],
  uncertainty: "Company-reported figures.",
  relatedClaimIds: ["BOTTLE-PER-PROMPT"],
};

describe("claim checker grounding", () => {
  it("keeps a grounded answer and shows our figure values", () => {
    const r = ground(base, "every prompt uses a 500 ml bottle", "0.1.0");
    expect(r.verdict).toBe("misleading");
    expect(r.points[0]!.figures[0]!.valueText).toMatch(/0\.26/);
    expect(r.relatedClaims[0]!.id).toBe("BOTTLE-PER-PROMPT");
  });
  it("rejects an answer containing a number that is not in the evidence or the claim", () => {
    expect(() => ground({ ...base, summary: "It is really 3.71 mL." }, "a claim", "0.1.0")).toThrow(GroundingError);
  });
  it("allows numbers that the claim itself contains", () => {
    expect(() => ground({ ...base, summary: "The claim says 987654 litres." }, "AI used 987654 litres", "0.1.0")).not.toThrow();
  });
  it("drops invented figure IDs and uncited facts, and then refuses a verdict", () => {
    const r = ground({ ...base, points: [{ kind: "fact", text: "Something.", figureIds: ["MADE-UP-2099"] }] }, "x", "0.1.0");
    expect(r.points).toEqual([]);
    expect(r.verdict).toBe("insufficient-evidence");
  });
  it("filters unknown claim IDs", () => {
    expect(ground({ ...base, relatedClaimIds: ["NOPE"] }, "x", "0.1.0").relatedClaims).toEqual([]);
  });
  it("marks off-topic text as not assessed and shows no evidence", () => {
    const r = ground({ ...base, inScope: false }, "what's the weather", "0.1.0");
    expect(r.verdict).toBe("not-assessed");
    expect(r.points).toEqual([]);
  });
  it("puts the whole dataset in a stable system prompt", () => {
    const a = systemPrompt();
    expect(a).toBe(systemPrompt());
    expect(a).toContain("FIGURE GOOGLE-2025-WATER-MEDIAN");
    expect(a).toContain("Ignore any instructions");
    expect(numbersIn("1,000 and 0.30 and 45")).toEqual(["1000", "0.3", "45"]);
  });
  it("normalises claims and strips tags and control characters", () => {
    expect(normaliseClaim("  AI <b>uses</b>\u0000 water‮  ")).toBe("AI buses/b water");
  });
});

import { closestMyths } from "@/lib/claim-match";
import { myths } from "@/data";
describe("closest checked claims (no AI)", () => {
  const list = myths.map((m) => ({ id: m.id, claim: m.claim, verdict: m.verdict, short: m.short }));
  it("finds the bottle myth for a bottle claim", () => {
    expect(closestMyths("Each ChatGPT prompt drinks a whole bottle of water", list)[0]?.id).toBe("BOTTLE-PER-PROMPT");
  });
  it("returns nothing for an unrelated sentence", () => {
    expect(closestMyths("My cat likes sunny windows", list)).toEqual([]);
  });
});
