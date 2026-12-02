/**
 * Display helpers. The results screen is deliberately minimal — headline plus
 * ranked bars — so this module stays small and deterministic.
 */
import type { EvaluatableOutfit, Outcome } from "./domain";

/** Append a full stop unless the text already ends with punctuation. */
export function withPeriod(text: string): string {
  const t = text.trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

/**
 * Verdict words for each rubric, mirroring the question rubrics in
 * jev-evaluate.ts. Display only — composition never reads these.
 */
const SCORE_WORDS = {
  occasion: ["Wrong", "Off", "Acceptable", "Good", "Great", "Perfect"],
  dressCode: ["Violates", "Off-code", "Borderline", "Meets it", "Fits well", "Exemplary"],
  weather: ["Impractical", "Poor", "Workable", "Suitable", "Ideal"],
  vibe: ["Contradicts", "Dilutes", "Neutral", "Matches", "Perfect"],
} as const;

/** The word for a 0–5 (occasion, dress code) or 0–4 (weather, vibe) score. */
export function scoreWord(kind: keyof typeof SCORE_WORDS, score: number | null | undefined): string {
  const words = SCORE_WORDS[kind];
  const i = Math.max(0, Math.min(words.length - 1, Math.round(score ?? 0)));
  return words[i]!;
}

/**
 * Ranked list including the winner, for the comparison bars.
 * Jev's win probability leads; the composite and confidence break ties.
 */
export function rankedOutfits(outcome: Outcome): EvaluatableOutfit[] {
  return [...outcome.outfits].sort((a, b) => {
    if (b.winProbability !== a.winProbability) return b.winProbability - a.winProbability;
    if (b.composite !== a.composite) return b.composite - a.composite;
    return b.confidence - a.confidence;
  });
}
