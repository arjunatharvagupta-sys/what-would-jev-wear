import { describe, expect, it } from "vitest";
import { rankedOutfits, withPeriod } from "../src/lib/format";
import type { Outcome } from "../src/lib/domain";

function outcome(overrides: Partial<Outcome> = {}): Outcome {
  return {
    winnerId: "a",
    winnerConfidence: 0.7,
    tooCloseToCall: false,
    dimensions: { weather: true, vibe: true },
    usage: { input_tokens: 0, output_tokens: 0 },
    model: "jev-test",
    outfits: [
      {
        id: "a",
        label: "Outfit A",
        description: "White oxford, dark jeans",
        composite: 0.9,
        winProbability: 0.6,
        confidence: 0.8,
        flagged: false,
        issueItem: null,
        fit: { occasion: 5, dressCode: 4, weather: 3, vibe: 4 },
      },
      {
        id: "b",
        label: "Outfit B",
        description: "Navy crewneck, wool trousers",
        composite: 0.6,
        winProbability: 0.3,
        confidence: 0.7,
        flagged: true,
        issueItem: "shoes",
        fit: { occasion: 3, dressCode: 3, weather: 3, vibe: 2 },
      },
    ],
    ...overrides,
  };
}

describe("withPeriod", () => {
  it("adds a full stop to bare lines", () => {
    expect(withPeriod("Wear the oxford")).toBe("Wear the oxford.");
  });

  it("leaves existing punctuation alone", () => {
    expect(withPeriod("Already done.")).toBe("Already done.");
    expect(withPeriod("Really?")).toBe("Really?");
    expect(withPeriod("Wow!")).toBe("Wow!");
  });
});

describe("rankedOutfits", () => {
  it("ranks by Jev win probability, then composite, then confidence", () => {
    const o = outcome();
    o.outfits = [
      { ...o.outfits[0]!, winProbability: 0.39, composite: 0.9 },
      { ...o.outfits[1]!, winProbability: 0.51, composite: 0.6 },
    ];
    const ranked = rankedOutfits(o);
    expect(ranked.map((x) => x.id)).toEqual(["b", "a"]);
  });

  it("does not mutate the outcome", () => {
    const o = outcome();
    rankedOutfits(o);
    expect(o.outfits[0]!.id).toBe("a");
  });

  it("breaks probability ties with the composite", () => {
    const o = outcome();
    o.outfits = [
      { ...o.outfits[0]!, winProbability: 0.5, composite: 0.7 },
      { ...o.outfits[1]!, winProbability: 0.5, composite: 0.9 },
    ];
    expect(rankedOutfits(o).map((x) => x.id)).toEqual(["b", "a"]);
  });
});
