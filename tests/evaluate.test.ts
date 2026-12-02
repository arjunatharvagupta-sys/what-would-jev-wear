import { describe, expect, it } from "vitest";
import { buildRequest, buildState, parseOutcome } from "../src/lib/jev-evaluate";
import type { OccasionInput, Outfit } from "../src/lib/domain";
import type { TypeSafeAnswer } from "../src/lib/typesafe";

const occasion: OccasionInput = {
  event: "Dinner at an Italian place",
  dressCode: "smart-casual",
  weather: ["10–19°C / 50–67°F"],
  vibe: ["effortless"],
};

const outfits: Outfit[] = [
  { id: "a", label: "Outfit A", description: "White oxford, dark jeans, chukka boots" },
  { id: "b", label: "Outfit B", description: "Navy crewneck, wool trousers, sneakers" },
];

function answerFor(key: string): TypeSafeAnswer | undefined {
  if (key === "winner")
    return { type: "choice", choice: "b", probabilities: { a: 0.35, b: 0.65 }, confidence: 0.62 };
  if (key.startsWith("fit_"))
    return { type: "score", score: 4, legend: {}, probabilities: {}, confidence: 0.8 };
  if (key.startsWith("dress_"))
    return { type: "score", score: 4, legend: {}, probabilities: {}, confidence: 0.75 };
  if (key.startsWith("weather_"))
    return { type: "score", score: 3, legend: {}, probabilities: {}, confidence: 0.7 };
  if (key.startsWith("vibe_"))
    return { type: "score", score: 4, legend: {}, probabilities: {}, confidence: 0.9 };
  if (key.startsWith("flag_"))
    return { type: "noul", noul: 0.2 };
  if (key.startsWith("issue_"))
    return { type: "choice", choice: "none", probabilities: {}, confidence: 0.5 };
  return undefined;
}

describe("buildState", () => {
  it("uses 'not specified' for absent fields", () => {
    const state = buildState({ ...occasion, weather: [], vibe: [], dressCode: "" }, outfits);
    expect(state.occasion.dress_code).toBe("not specified");
    expect(state.occasion.weather_context).toBe("not specified");
    expect(state.occasion.vibe).toBe("not specified");
  });

  it("joins weather and vibe chips into a comma list", () => {
    const state = buildState(occasion, outfits);
    expect(state.occasion.weather_context).toBe("10–19°C / 50–67°F");
    expect(state.occasion.vibe).toBe("effortless");
  });
});

describe("buildRequest", () => {
  it("asks one atomic question per outfit per dimension", () => {
    const req = buildRequest(occasion, outfits, "jev-latest");
    const ids = Object.keys(req.questions);
    expect(ids).toContain("winner");
    for (const o of outfits) {
      expect(ids).toContain(`fit_${o.id}`);
      expect(ids).toContain(`dress_${o.id}`);
      expect(ids).toContain(`weather_${o.id}`);
      expect(ids).toContain(`vibe_${o.id}`);
      expect(ids).toContain(`flag_${o.id}`);
      expect(ids).toContain(`issue_${o.id}`);
    }
    expect(req.model).toBe("jev-latest");
  });

  it("references state fields with backtick paths", () => {
    const req = buildRequest(occasion, outfits, "jev-latest");
    const winnerQ = req.questions.winner!;
    expect(JSON.stringify(winnerQ.instructions)).toContain("`occasion`");
    expect(JSON.stringify(winnerQ.instructions)).toContain("`outfits`");
  });

  it("offers each outfit as a winner option", () => {
    const req = buildRequest(occasion, outfits, "jev-latest");
    const criteria = req.questions.winner!.criteria as Record<string, string | null>;
    expect(Object.keys(criteria)).toEqual(["a", "b"]);
    expect(criteria["a"]).toBe("Outfit A");
  });
});

describe("parseOutcome", () => {
  const answers = Object.fromEntries(
    ["winner", "fit_a", "fit_b", "dress_a", "dress_b", "weather_a", "weather_b", "vibe_a", "vibe_b", "flag_a", "flag_b", "issue_a", "issue_b"].map((k) => [k, answerFor(k)]),
  ) as Record<string, TypeSafeAnswer>;

  it("extracts the winner, probability, and confidence", () => {
    const outcome = parseOutcome(occasion, outfits, answers, { input_tokens: 1, output_tokens: 1 }, "jev-test");
    expect(outcome.winnerId).toBe("b");
    expect(outcome.winnerConfidence).toBeCloseTo(0.62, 5);
    expect(outcome.tooCloseToCall).toBe(false);
    const b = outcome.outfits.find((o) => o.id === "b")!;
    expect(b.winProbability).toBeCloseTo(0.65, 5);
  });

  it("composes per-outfit scores on the right scales", () => {
    const outcome = parseOutcome(occasion, outfits, answers, { input_tokens: 1, output_tokens: 1 }, "jev-test");
    const a = outcome.outfits.find((o) => o.id === "a")!;
    expect(a.fit.occasion).toBe(4);
    expect(a.fit.weather).toBe(3);
    expect(a.fit.vibe).toBe(4);
    expect(a.composite).toBeGreaterThan(0.6);
    expect(a.composite).toBeLessThanOrEqual(1);
  });

  it("flags nothing when noul is low", () => {
    const outcome = parseOutcome(occasion, outfits, answers, { input_tokens: 1, output_tokens: 1 }, "jev-test");
    expect(outcome.outfits.every((o) => !o.flagged)).toBe(true);
  });

  it("marks tooCloseToCall below the confidence gate", () => {
    const low: Record<string, TypeSafeAnswer> = {
      ...answers,
      winner: { type: "choice", choice: "a", probabilities: { a: 0.51, b: 0.49 }, confidence: 0.3 },
    };
    const outcome = parseOutcome(occasion, outfits, low, { input_tokens: 1, output_tokens: 1 }, "jev-test");
    expect(outcome.tooCloseToCall).toBe(true);
  });

  it("keeps weather/vibe null when the occasion omitted them", () => {
    const o2 = { ...occasion, weather: [], vibe: [] };
    const outcome = parseOutcome(o2, outfits, answers, { input_tokens: 1, output_tokens: 1 }, "jev-test");
    const a = outcome.outfits.find((o) => o.id === "a")!;
    expect(a.fit.weather).toBeNull();
    expect(a.fit.vibe).toBeNull();
    expect(outcome.dimensions.weather).toBe(false);
  });
});
