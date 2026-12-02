/** Shared domain model. */
import type { ChoiceAnswer, ScoreAnswer } from "./typesafe";

export type Outfit = {
  /** Stable short id used as the Jev Choice key: "a" … "e". */
  id: string;
  /** Editorial label derived from the id: "Outfit A". */
  label: string;
  /** The user's one-line description of what they'd wear. */
  description: string;
};

export type OccasionInput = {
  /** What are you going to? Free text, the one required field. */
  event: string;
  /** Dress code, from chips or free text. Empty = unspecified. */
  dressCode: string;
  /** Weather chips (degree ranges, rain, snow, wind…). Optional. */
  weather: string[];
  /** Vibe chips, comma-separated labels. Optional. */
  vibe: string[];
};

export type EvaluatableOutfit = Outfit & {
  /** 0–5 composite of occasion + dress + weather + vibe (0–4 each, rescaled). */
  composite: number;
  /** Jev's probability that this outfit wins (from the winner Choice). */
  winProbability: number;
  /** Composite score confidence (mean of the contributing Score confidences). */
  confidence: number;
  /** True when flagged as containing an obvious mismatch worth warning about. */
  flagged: boolean;
  /** Which category Jev flagged, e.g. "shoes" — filled when flagged. */
  issueItem: string | null;
  /** Per-dimension raw scores, for display. */
  fit: { occasion: number; dressCode: number; weather: number | null; vibe: number | null };
};

export type Outcome = {
  winnerId: string;
  /** Jev's confidence on the winner Choice (0–1). */
  winnerConfidence: number;
  /** True when winnerConfidence is below the "too close to call" gate. */
  tooCloseToCall: boolean;
  outfits: EvaluatableOutfit[];
  /** Question ids evaluated for each outfit — used by the display layer. */
  dimensions: { weather: boolean; vibe: boolean };
  usage: { input_tokens: number; output_tokens: number };
  model: string;
};

export type WinnerAnswer = ChoiceAnswer;
export type FitAnswer = ScoreAnswer;

export const OUTFIT_IDS = ["a", "b", "c", "d", "e"] as const;

export function outfitLabel(id: string): string {
  const idx = OUTFIT_IDS.indexOf(id as (typeof OUTFIT_IDS)[number]);
  return `Outfit ${String.fromCharCode(65 + idx)}`;
}

/**
 * A short title for an outfit, derived from the user's own words: the first
 * comma-separated segment, capitalized. Used inside sentences where the full
 * line would be unwieldy. Results themselves show the full typed line.
 */
export function outfitShortTitle(o: { description: string }): string {
  const desc = o.description.trim();
  if (!desc) return "This outfit";
  const first = desc.split(",")[0]?.trim() || desc;
  return first.charAt(0).toUpperCase() + first.slice(1);
}

/** The built-in example scenario, injected by "Try an example". */
export const EXAMPLE: { occasion: OccasionInput; outfits: string[] } = {
  occasion: {
    event: "Dinner at a nice-but-not-stuffy Italian place in SoHo, 8pm",
    dressCode: "Smart casual",
    weather: ["10–19°C / 50–67°F", "In & out"],
    vibe: ["Effortless", "Polished"],
  },
  outfits: [
    "White oxford shirt, dark straight jeans, suede chukka boots, slim brown belt",
    "Fine-gauge navy crewneck, white tee underneath, grey wool trousers, white leather sneakers",
    "Black double-breasted blazer, cream silk shirt, black tailored trousers, loafers",
  ],
};
