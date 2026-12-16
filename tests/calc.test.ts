import { describe, expect, it } from "vitest";
import { add, equivalents, mul, point, range, spread, totals, withElectricity, DAYS_PER_MONTH } from "@/lib/calc";
import { formatVolumeMl, rangeText, roundSig } from "@/lib/format";

describe("ranges", () => {
  it("rejects inverted ranges", () => {
    expect(() => range(2, 1, 3)).toThrow();
  });
  it("multiplies end to end", () => {
    expect(mul(range(1, 2, 3), range(10, 10, 20))).toEqual({ low: 10, central: 20, high: 60 });
  });
  it("adds end to end", () => {
    expect(add(point(1), range(0, 1, 2))).toEqual({ low: 1, central: 2, high: 3 });
  });
  it("reports spread", () => {
    expect(spread(range(2, 5, 20))).toBe(10);
    expect(spread(range(0, 1, 2))).toBe(Infinity);
  });
});

describe("electricity boundary", () => {
  it("Wh × L/kWh gives mL directly", () => {
    // 1 Wh at 2 L/kWh = 0.001 kWh × 2 L/kWh = 0.002 L = 2 mL
    expect(withElectricity(point(0), point(1), point(2))).toEqual(point(2));
  });
  it("adds on-site water", () => {
    expect(withElectricity(point(0.5), point(1), range(1, 2, 3))).toEqual({ low: 1.5, central: 2.5, high: 3.5 });
  });
});

describe("totals", () => {
  it("scales per prompt to day, month and year", () => {
    const t = totals(point(2), { promptsPerDay: 10, lengthFactor: point(1) });
    expect(t.daily.central).toBe(20);
    expect(t.annual.central).toBe(7300);
    expect(t.monthly.central).toBeCloseTo(20 * DAYS_PER_MONTH);
  });
  it("applies the length factor", () => {
    const t = totals(point(2), { promptsPerDay: 1, lengthFactor: range(0.5, 1, 3) });
    expect(t.perPrompt).toEqual({ low: 1, central: 2, high: 6 });
  });
  it("rejects nonsense usage", () => {
    expect(() => totals(point(1), { promptsPerDay: -1, lengthFactor: point(1) })).toThrow();
    expect(() => totals(point(1), { promptsPerDay: Number.NaN, lengthFactor: point(1) })).toThrow();
  });
  it("zero use is zero water", () => {
    expect(totals(point(5), { promptsPerDay: 0, lengthFactor: point(1) }).annual.high).toBe(0);
  });
});

describe("formatting", () => {
  it("rounds to two significant figures by default", () => {
    expect(roundSig(0.2649)).toBe(0.26);
    expect(roundSig(1234)).toBe(1200);
    expect(roundSig(0.0019)).toBe(0.0019);
  });
  it("picks a readable unit", () => {
    expect(formatVolumeMl(260)).toEqual({ value: "260", unit: "mL" });
    expect(formatVolumeMl(1900)).toEqual({ value: "1.9", unit: "L" });
    expect(formatVolumeMl(2_500_000)).toEqual({ value: "2,500", unit: "L" });
    expect(formatVolumeMl(250_000_000)).toEqual({ value: "250", unit: "m³" });
  });
  it("writes ranges in one unit", () => {
    expect(rangeText(10, 50)).toBe("10–50 mL");
    expect(rangeText(800, 1900)).toBe("0.8–1.9 L");
    expect(rangeText(5, 5)).toBe("5 mL");
  });
  it("counts equivalents", () => {
    expect(equivalents(500, 250)).toBe(2);
    expect(() => equivalents(1, 0)).toThrow();
  });
});
