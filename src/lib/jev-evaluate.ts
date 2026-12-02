/**
 * The Jev layer.
 *
 * Architecture (per TypeSafe docs): atomic questions, one state, one request.
 * Every question is evaluated independently and in parallel; answers compose
 * deterministically in compose.ts. Speculative fan-out: every question for
 * every outfit goes out in a single systemOne call.
 *
 * State is structured; questions reference its fields by backtick paths.
 */
import { choice, evaluate, noul, score, type SystemOneRequest, type TypeSafeAnswer } from "./typesafe";
import type { ChoiceAnswer } from "./typesafe";
import type {
  EvaluatableOutfit,
  OccasionInput,
  Outcome,
  Outfit,
} from "./domain";
import { OUTFIT_IDS } from "./domain";
import { compositeScore, meanConfidence, FLAG_THRESHOLD, WINNER_CONFIDENCE_GATE } from "./compose";
import { outfitLabel } from "./domain";

export { outfitLabel };

/** Maximum outfits supported by the question set. */
export const MAX_OUTFITS = OUTFIT_IDS.length;
/** Minimum before a comparison is meaningful. */
export const MIN_OUTFITS = 2;

/** Editorial names for the issue categories (also the Choice keys). */
export const ISSUE_ITEMS = [
  "shoes",
  "outerwear",
  "accessories",
  "trousers",
  "top",
  "headwear",
  "none",
] as const;
export type IssueItem = (typeof ISSUE_ITEMS)[number];

export const ISSUE_ITEM_LABELS: Record<IssueItem, string> = {
  shoes: "the shoes",
  outerwear: "the outerwear",
  accessories: "the accessories",
  trousers: "the trousers",
  top: "the top",
  headwear: "the headwear",
  none: "nothing",
};

/* ------------------------------------------------------------------ */
/* Rubrics: each level is a concrete, gradable description. */

const OCCASION_RUBRIC = [
  "Wrong for the event — clearly inappropriate.",
  "Off — misses what the event calls for.",
  "Acceptable — neither good nor bad for the event.",
  "Good — suits the event well.",
  "Great — tuned to the event.",
  "Perfect — exactly what this event calls for.",
];

const DRESS_CODE_RUBRIC = [
  "Violates the dress code.",
  "Underdressed or off-code.",
  "Borderline — arguable either way.",
  "Meets the dress code.",
  "Fits the dress code well.",
  "Exemplary for this dress code.",
];

const WEATHER_RUBRIC = [
  "Impractical — will be genuinely uncomfortable.",
  "Poor — fights the conditions.",
  "Workable with compromises.",
  "Suitable for the conditions.",
  "Ideal for the conditions.",
];

const VIBE_RUBRIC = [
  "Contradicts the requested vibe.",
  "Dilutes the vibe.",
  "Neutral toward the vibe.",
  "Matches the vibe.",
  "Perfectly on-vibe.",
];

const ISSUE_CRITERIA: Record<IssueItem, string> = {
  shoes: "Footwear — the most common formality clash.",
  outerwear: "Jacket or coat layer.",
  accessories: "Bag, belt, watch, jewelry, scarf.",
  trousers: "Trousers, jeans, or skirt.",
  top: "Shirt, knit, or top layer.",
  headwear: "Hat or cap.",
  none: "Nothing clashes inside the outfit.",
};

/* ------------------------------------------------------------------ */
/* Request building                                                    */
/* ------------------------------------------------------------------ */

/** The single structured state every question sees. */
export function buildState(occasion: OccasionInput, outfits: Outfit[]) {
  return {
    occasion: {
      event: occasion.event,
      dress_code: occasion.dressCode || "not specified",
      weather_context: occasion.weather.length > 0 ? occasion.weather.join(", ") : "not specified",
      vibe: occasion.vibe.length > 0 ? occasion.vibe.join(", ") : "not specified",
    },
    outfits: outfits.map((o) => ({
      id: o.id,
      label: o.label,
      description: o.description,
    })),
  };
}

/**
 * All atomic questions for one evaluation.
 * Weather and vibe questions are still sent (speculative fan-out — they are
 * cheap) but compose.ts ignores them when the field was absent.
 */
export function buildQuestions(
  outfits: Outfit[],
  hasWeather: boolean,
  hasVibe: boolean,
): SystemOneRequest["questions"] {
  const q: SystemOneRequest["questions"] = {};
  const idList = outfits.map((o) => o.id).join(", ");

  // 1. Winner: which outfit best fits this occasion?
  const winnerCriteria: Record<string, string | null> = {};
  for (const o of outfits) winnerCriteria[o.id] = o.label;
  q.winner = choice(
    `Given \`occasion\` and the outfits listed under \`outfits\`, which outfit is the best choice for this occasion? The options are outfit ids: ${idList}.`,
    winnerCriteria,
  );

  // 2–5. Per-outfit dimension scores.
  for (const o of outfits) {
    const d = `\`outfits\` entry with id "${o.id}" (${o.label}: ${o.description})`;

    q[`fit_${o.id}`] = score(
      `How well does ${d} fit the event described in \`occasion.event\`? Judge overall fit for the occasion only.`,
      OCCASION_RUBRIC,
    );

    q[`dress_${o.id}`] = score(
      `Given \`occasion.dress_code\`, how well does ${d} satisfy that dress code? Judge dress-code compliance only.`,
      DRESS_CODE_RUBRIC,
    );

    q[`weather_${o.id}`] = score(
      `Given \`occasion.weather_context\`, how suitable is ${d} for those conditions? Judge comfort and practicality in those conditions only.`,
      WEATHER_RUBRIC,
    );

    if (hasVibe) {
      q[`vibe_${o.id}`] = score(
        `How well does ${d} match the vibe described in \`occasion.vibe\`? Judge consistency with the requested vibe only.`,
        VIBE_RUBRIC,
      );
    }

    q[`flag_${o.id}`] = noul(
      `Is there an obvious mismatch inside ${d} — a single item whose formality or practicality clearly clashes with the rest of the outfit for this occasion? Judge within the outfit itself, not against the occasion.`,
      {
        true: "Yes, one item clearly sticks out or clashes.",
        false: "No, the outfit is internally coherent.",
      },
    );

    q[`issue_${o.id}`] = choice(
      `If ${d} has an internal mismatch, which single category is the mismatched item? If nothing clashes, choose "none".`,
      ISSUE_CRITERIA,
    );
  }

  void hasWeather;
  return q;
}

/** Full request for one evaluation (state + model + questions). */
export function buildRequest(
  occasion: OccasionInput,
  outfits: Outfit[],
  model: string,
): SystemOneRequest {
  return {
    state: buildState(occasion, outfits),
    model,
    questions: buildQuestions(outfits, occasion.weather.length > 0, occasion.vibe.length > 0),
  };
}

/* ------------------------------------------------------------------ */
/* Answer parsing                                                      */
/* ------------------------------------------------------------------ */

const num = (a: TypeSafeAnswer | undefined): number | null =>
  a && a.type === "score" ? a.score : null;

/** Parse typed answers into an Outcome (composition lives in compose.ts). */
export function parseOutcome(
  occasion: OccasionInput,
  outfits: Outfit[],
  answers: Record<string, TypeSafeAnswer>,
  usage: { input_tokens: number; output_tokens: number },
  model: string,
): Outcome {
  const winner = answers.winner;
  if (!winner || winner.type !== "choice") throw new Error("Missing winner answer from Jev.");
  const winnerAnswer = winner as ChoiceAnswer;

  const scored: EvaluatableOutfit[] = outfits.map((o) => {
    const occasionScore = num(answers[`fit_${o.id}`]) ?? 0;
    const dressCode = num(answers[`dress_${o.id}`]) ?? 0;
    const weather = occasion.weather.length > 0 ? num(answers[`weather_${o.id}`]) : null;
    const vibe = occasion.vibe.length > 0 ? num(answers[`vibe_${o.id}`]) : null;

    const conf = (key: string): number => {
      const a = answers[key];
      return a && a.type === "score" ? a.confidence : 0;
    };

    const flag = answers[`flag_${o.id}`];
    const issue = answers[`issue_${o.id}`];

    return {
      ...o,
      composite: compositeScore({ occasion: occasionScore, dressCode, weather, vibe }),
      winProbability: winnerAnswer.probabilities[o.id] ?? 0,
      confidence: meanConfidence([
        conf(`fit_${o.id}`),
        conf(`dress_${o.id}`),
        weather !== null ? conf(`weather_${o.id}`) : null,
        vibe !== null ? conf(`vibe_${o.id}`) : null,
      ]),
      flagged:
        flag !== undefined && flag.type === "noul" ? flag.noul >= FLAG_THRESHOLD : false,
      issueItem:
        issue !== undefined && issue.type === "choice" && issue.choice !== "none" ? issue.choice : null,
      fit: { occasion: occasionScore, dressCode, weather, vibe },
    };
  });

  return {
    winnerId: winnerAnswer.choice,
    winnerConfidence: winnerAnswer.confidence,
    tooCloseToCall: winnerAnswer.confidence < WINNER_CONFIDENCE_GATE,
    outfits: scored,
    dimensions: { weather: occasion.weather.length > 0, vibe: occasion.vibe.length > 0 },
    usage,
    model,
  };
}

/* ------------------------------------------------------------------ */
/* Evaluation entry points                                             */
/* ------------------------------------------------------------------ */

export async function evaluateOutfits(
  config: { apiKey: string; baseUrl: string; model: string },
  occasion: OccasionInput,
  outfits: Outfit[],
): Promise<Outcome> {
  const request = buildRequest(occasion, outfits, config.model);
  const response = await evaluate(config, request);
  return parseOutcome(occasion, outfits, response.answers, response.usage, response.model);
}

/* ------------------------------------------------------------------ */
/* "What would you change?"                                            */
/* ------------------------------------------------------------------ */

export type ChangeVerdict = {
  verdict: "worse" | "same" | "better";
  headline: string;
  keepsVibe: boolean;
  improvesFit: boolean;
  improves: number;
  preserves: number;
};

/**
 * Second systemOne call: judge the user's proposed change against the winner.
 * Two independent nouls — fit improvement and vibe preservation.
 */
export async function evaluateChange(
  config: { apiKey: string; baseUrl: string; model: string },
  occasion: OccasionInput,
  winningOutfit: Outfit,
  change: string,
): Promise<ChangeVerdict> {
  const state = {
    occasion: buildState(occasion, [winningOutfit]).occasion,
    outfit: { description: winningOutfit.description },
    proposed_change: change,
  };
  const response = await evaluate(config, {
    state,
    model: config.model,
    questions: {
      improves: noul(
        "Does applying `proposed_change` to the outfit in `outfit` make it fit `occasion` better?",
        {
          true: "The change clearly improves fit for the occasion.",
          false: "The change is neutral or makes it worse.",
        },
      ),
      preserves: noul(
        "After applying `proposed_change`, does the outfit still match the vibe in `occasion.vibe`?",
        {
          true: "The vibe survives the change.",
          false: "The change breaks or dilutes the vibe.",
        },
      ),
    },
  });

  const imp = response.answers.improves;
  const pre = response.answers.preserves;
  const improvesFit = imp.type === "noul" ? imp.noul >= 0.6 : false;
  const keepsVibe = pre.type === "noul" ? pre.noul >= 0.5 : false;
  const improvesN = imp.type === "noul" ? imp.noul : 0.5;
  const preservesN = pre.type === "noul" ? pre.noul : 0.5;

  const verdict: ChangeVerdict["verdict"] =
    improvesFit && keepsVibe ? "better" : !improvesFit && !keepsVibe ? "worse" : "same";

  const headline =
    verdict === "better"
      ? "Worth changing — it sharpens the fit without losing the vibe."
      : verdict === "worse"
        ? "Keep it as is — the change costs more than it gives."
        : improvesFit
          ? "Marginal — it helps the fit, but softens the vibe."
          : "Safe, but it won't move the needle.";
  return { verdict, headline, keepsVibe, improvesFit, improves: improvesN, preserves: preservesN };
}
