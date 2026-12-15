import { describe, expect, it } from "vitest";
import { figureValueText, numText } from "@/lib/format";

describe("figureValueText", () => {
  it("formats values, ranges and special units", () => {
    expect(figureValueText({ value: 0.26, unit: "mL" })).toBe("0.26 mL");
    expect(figureValueText({ low: 10, high: 50, unit: "mL" })).toBe("10–50 mL");
    expect(figureValueText({ value: 33, unit: "x" })).toBe("33-fold");
    expect(figureValueText({ value: 49, unit: "%" })).toBe("49%");
    expect(figureValueText({ low: 380000000, high: 600000000, unit: "m3" })).toBe("380–600 million m³");
    expect(figureValueText({ value: 5400000, unit: "L" })).toBe("5.4 million L");
    expect(numText(281000)).toBe("281,000");
  });
});
