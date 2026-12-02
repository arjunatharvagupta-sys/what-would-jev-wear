/**
 * Minimal typed client for the TypeSafe System One API.
 * Implements the documented HTTP contract (docs.typesafe.ai/api):
 *
 *   POST {baseUrl}/v1/systemone
 *   Authorization: Bearer <key>
 *   { state, model, questions: { <id>: { type, instructions, criteria } } }
 *
 * Retry policy: exponential backoff with jitter on 429 / 529 / network errors,
 * honouring Retry-After / retry-after-ms when present. No retries on 401 / 422 —
 * those are configuration errors, not transient ones.
 */

export type TypeSafeConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  /** Full POST path for systemOne. When set, it replaces {baseUrl}/v1/systemone. */
  endpoint?: string;
};

export type NoulQuestion = {
  type: "noul";
  instructions: string | object | unknown[];
  criteria?: { true?: string; false?: string };
};

export type ChoiceQuestion = {
  type: "choice";
  instructions: string | object | unknown[];
  criteria: Record<string, string | object | unknown[] | null>;
};

export type ScoreQuestion = {
  type: "score";
  instructions: string | object | unknown[];
  criteria: (string | object | unknown[])[];
};

export type TypeSafeQuestion = NoulQuestion | ChoiceQuestion | ScoreQuestion;

export type NoulAnswer = { type: "noul"; noul: number };
export type ChoiceAnswer = {
  type: "choice";
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
};
export type ScoreAnswer = {
  type: "score";
  score: number;
  legend: Record<string, string>;
  probabilities: Record<string, number>;
  confidence: number;
};
export type TypeSafeAnswer = NoulAnswer | ChoiceAnswer | ScoreAnswer;

export type SystemOneRequest = {
  state: unknown;
  model?: string;
  questions: Record<string, TypeSafeQuestion>;
};

export type SystemOneResponse = {
  model: string;
  answers: Record<string, TypeSafeAnswer>;
  usage: { input_tokens: number; output_tokens: number };
};

export class TypeSafeError extends Error {
  readonly status: number;
  /** True when retrying could plausibly help (rate limit, overload, network). */
  readonly transient: boolean;
  constructor(status: number, message: string) {
    super(message);
    this.name = "TypeSafeError";
    this.status = status;
    this.transient = status === 429 || status === 529 || status === 0;
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Exponential backoff with jitter. Exported for tests. */
export function backoffDelays(retries: number): number[] {
  const out: number[] = [];
  for (let attempt = 0; attempt < retries; attempt++) {
    const base = 500 * 2 ** attempt; // 500, 1000, 2000 …
    out.push(base + Math.random() * 250);
  }
  return out;
}

export async function evaluate(
  config: TypeSafeConfig,
  request: SystemOneRequest,
  options: { fetchImpl?: typeof fetch; retries?: number; sleepImpl?: (ms: number) => Promise<void> } = {},
): Promise<SystemOneResponse> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleepImpl = options.sleepImpl ?? sleep;
  const retries = options.retries ?? 2;
  const model = request.model ?? config.model;

  const url = config.endpoint ?? `${config.baseUrl.replace(/\/$/, "")}/v1/systemone`;
  const delays = backoffDelays(retries);
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // Empty apiKey = the endpoint authenticates server-side (here.now's
      // /ask proxy injects Authorization from the TYPESAFE_API_KEY variable).
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
      const res = await fetchImpl(url, { method: "POST", headers, body: JSON.stringify({ ...request, model }) });

      if (res.ok) {
        return (await res.json()) as SystemOneResponse;
      }

      let detail = "";
      try {
        const body = (await res.json()) as { detail?: { message?: string } | string };
        detail =
          typeof body?.detail === "object" && body.detail !== null && "message" in body.detail
            ? String(body.detail.message)
            : String(body?.detail ?? "");
      } catch {
        /* non-JSON error body */
      }

      if (res.status === 401)
        throw new TypeSafeError(
          401,
          "TypeSafe rejected the API key (401). Locally: check the key in src/lib/config.ts. On here.now: check the TYPESAFE_API_KEY variable.",
        );
      if (res.status === 404)
        throw new TypeSafeError(
          404,
          "The /ask route didn't answer (404). Publish the site with .herenow/proxy.json present, and publish it authenticated (see README).",
        );
      if (res.status === 422) throw new TypeSafeError(422, `TypeSafe rejected the request as malformed (422). ${detail}`);
      if (res.status === 429 || res.status === 529) {
        const ra = res.headers.get("retry-after-ms");
        const raHeader = res.headers.get("retry-after");
        const serverWait = ra ? Number(ra) : raHeader ? Number(raHeader) * 1000 : undefined;
        const wait = Number.isFinite(serverWait) && (serverWait as number) > 0 ? (serverWait as number) : delays[attempt];
        if (attempt < retries) {
          await sleepImpl(wait);
          continue;
        }
        throw new TypeSafeError(res.status, `TypeSafe is rate-limiting or overloaded (${res.status}). Try again in a moment.`);
      }
      throw new TypeSafeError(res.status, `TypeSafe request failed (${res.status}). ${detail}`.trim());
    } catch (err) {
      if (err instanceof TypeSafeError && !err.transient) throw err;
      lastError = err;
      if (attempt < retries) {
        await sleepImpl(delays[attempt]);
        continue;
      }
    }
  }

  if (lastError instanceof TypeSafeError) throw lastError;
  // The request never completed — on a deployed site this means the /ask
  // proxy route isn't there (missing .herenow/proxy.json), not connectivity.
  const deployed =
    typeof location !== "undefined" && !["localhost", "127.0.0.1"].includes(location.hostname);
  throw new TypeSafeError(
    0,
    deployed
      ? "Couldn't reach the /ask proxy. Republish with .herenow/proxy.json in the site (see README)."
      : "Could not reach TypeSafe. Check your connection and try again.",
  );
}

/* ---- Question builders (mirror the official SDK's ergonomic helpers) ---- */

export const noul = (instructions: string | object, criteria?: NoulQuestion["criteria"]): NoulQuestion => ({
  type: "noul",
  instructions,
  ...(criteria ? { criteria } : {}),
});

export const choice = (instructions: string | object, criteria: ChoiceQuestion["criteria"]): ChoiceQuestion => ({
  type: "choice",
  instructions,
  criteria,
});

export const score = (instructions: string | object, criteria: ScoreQuestion["criteria"]): ScoreQuestion => ({
  type: "score",
  instructions,
  criteria,
});
