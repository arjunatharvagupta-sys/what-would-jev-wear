import { describe, expect, it } from "vitest";
import { compositeScore, composeOutcomes, meanConfidence, WEIGHTS, MAX_SCORES, FLAG_THRESHOLD, WINNER_CONFIDENCE_GATE } from "../src/lib/compose";

describe("compositeScore", () => {
  it("weights occasion most heavily", () => {
    const perfect = compositeScore({ occasion: 5, dressCode: 5, weather: 4, vibe: 4 });
    expect(perfect).toBeCloseTo(1, 5);
    const onlyOccasion = compositeScore({ occasion: 5, dressCode: 0, weather: 0, vibe: 0 });
    // 0.55/1.0 full weight on occasion, rest zero
    expect(onlyOccasion).toBeCloseTo(WEIGHTS.occasion / (WEIGHTS.occasion + WEIGHTS.dressCode + WEIGHTS.weather + WEIGHTS.vibe), 5);
  });

  it("renormalizes when weather and vibe are absent", () => {
    const withBoth = compositeScore({ occasion: 5, dressCode: 5, weather: 4, vibe: 4 });
    const withoutBoth = compositeScore({ occasion: 5, dressCode: 5, weather: null, vibe: null });
    expect(withBoth).toBeCloseTo(withoutBoth, 5);
  });

  it("penalizes bad weather when present", () => {
    const good = compositeScore({ occasion: 4, dressCode: 4, weather: 4, vibe: 4 });
    const badWeather = compositeScore({ occasion: 4, dressCode: 4, weather: 0, vibe: 4 });
    expect(badWeather).toBeLessThan(good);
  });

  it("stays within 0..1", () => {
    for (const occasion of [0, 2.5, 5]) {
      for (const dressCode of [0, 3, 5]) {
        for (const weather of [null, 0, 2, 4]) {
          for (const vibe of [null, 1, 4]) {
            const v = compositeScore({ occasion, dressCode, weather, vibe });
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  it("uses the documented scale factors", () => {
    expect(MAX_SCORES.occasion).toBe(5);
    expect(MAX_SCORES.dressCode).toBe(5);
    expect(MAX_SCORES.weather).toBe(4);
    expect(MAX_SCORES.vibe).toBe(4);
  });
});

describe("meanConfidence", () => {
  it("ignores absent dimensions", () => {
    expect(meanConfidence([0.9, null, 0.7])).toBeCloseTo(0.8, 5);
    expect(meanConfidence([])).toBe(0);
  });
});

describe("composeOutcomes", () => {
  const mk = (id: string, composite: number, winProbability: number, confidence: number) => ({
    id,
    composite,
    winProbability,
    confidence,
  });

  it("ranks by composite, then win probability, then confidence", () => {
    const ranked = composeOutcomes([
      mk("a", 0.7, 0.9, 0.5),
      mk("b", 0.9, 0.1, 0.5),
      mk("c", 0.7, 0.95, 0.4),
      mk("d", 0.7, 0.95, 0.8),
    ]);
    expect(ranked.map((o) => o.id)).toEqual(["b", "d", "c", "a"]);
  });

  it("does not mutate the input array", () => {
    const input = [mk("a", 0.1, 0, 0), mk("b", 0.9, 0, 0)];
    composeOutcomes(input);
    expect(input[0]!.id).toBe("a");
  });
});

describe("thresholds", () => {
  it("keeps the flags and gates at their documented values", () => {
    expect(FLAG_THRESHOLD).toBe(0.6);
    expect(WINNER_CONFIDENCE_GATE).toBe(0.5);
  });
});
