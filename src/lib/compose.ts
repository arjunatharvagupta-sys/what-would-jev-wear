/**
 * Deterministic composition of typed Jev answers. All weights and thresholds
 * live here — visible, testable, tunable in code rather than in prompts.
 * When priorities shift, change a coefficient, not a prompt.
 */

/** Weights for the composite score. Weather/vibe re-normalize when absent. */
export const WEIGHTS = {
  occasion: 0.55,
  dressCode: 0.25,
  weather: 0.1,
  vibe: 0.1,
} as const;

/** Scale factor: occasion/dress rubrics run 0–5, weather/vibe 0–4. */
export const MAX_SCORES = { occasion: 5, dressCode: 5, weather: 4, vibe: 4 } as const;

/** Noul probability at or above which we print an issue warning. */
export const FLAG_THRESHOLD = 0.6;

/** Below this winner confidence we refuse to fake a verdict. */
export const WINNER_CONFIDENCE_GATE = 0.5;

export type ScoreInput = {
  occasion: number;
  dressCode: number;
  weather: number | null;
  vibe: number | null;
};

/** Weighted 0–1 blend of the dimension scores, renormalized over present fields. */
export function compositeScore(s: ScoreInput): number {
  const parts: Array<{ v: number; w: number }> = [
    { v: s.occasion / MAX_SCORES.occasion, w: WEIGHTS.occasion },
    { v: s.dressCode / MAX_SCORES.dressCode, w: WEIGHTS.dressCode },
  ];
  if (s.weather !== null) parts.push({ v: s.weather / MAX_SCORES.weather, w: WEIGHTS.weather });
  if (s.vibe !== null) parts.push({ v: s.vibe / MAX_SCORES.vibe, w: WEIGHTS.vibe });
  const totalW = parts.reduce((acc, p) => acc + p.w, 0);
  return parts.reduce((acc, p) => acc + p.v * p.w, 0) / totalW;
}

export function meanConfidence(values: Array<number | null>): number {
  const present = values.filter((v): v is number => v !== null);
  if (present.length === 0) return 0;
  return present.reduce((a, b) => a + b, 0) / present.length;
}

/**
 * Display ranking: composite first, win probability as tiebreaker, then
 * confidence. Deterministic; identical answers always rank identically.
 */
export function composeOutcomes<T extends { composite: number; winProbability: number; confidence: number }>(
  outfits: T[],
): T[] {
  return [...outfits].sort((a, b) => {
    if (b.composite !== a.composite) return b.composite - a.composite;
    if (b.winProbability !== a.winProbability) return b.winProbability - a.winProbability;
    return b.confidence - a.confidence;
  });
}
