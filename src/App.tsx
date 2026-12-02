import { useCallback, useEffect, useState } from "react";
import { OccasionForm } from "./components/OccasionForm";
import { OutfitInput } from "./components/OutfitInput";
import { ResultsPanel } from "./components/ResultsPanel";
import { ChangeDialog } from "./components/ChangeDialog";
import { Rule } from "./components/ui";
import { evaluateChange, evaluateOutfits } from "./lib/jev-evaluate";
import { getConfig } from "./lib/config";
import { EXAMPLE, OUTFIT_IDS, outfitLabel, type OccasionInput, type Outcome, type Outfit } from "./lib/domain";
import { WEATHER } from "./lib/presets";
import { loadDraft, saveDraft } from "./lib/storage";

const DEFAULT_OCCASION: OccasionInput = {
  event: "",
  dressCode: "Smart casual",
  weather: [],
  vibe: ["Effortless"],
};

const DEFAULT_OUTFITS = ["", ""];

export default function App() {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [changeOpen, setChangeOpen] = useState(false);
  const [changeBusy, setChangeBusy] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);
  const [changeResult, setChangeResult] = useState<{ outfitId: string; headline: string; verdict: "worse" | "same" | "better" } | null>(null);

  // Restore the draft synchronously before first paint. Pick only known
  // fields so drafts saved by older versions (e.g. with a location field,
  // or weather labels that no longer exist) sanitize cleanly.
  const [occasion, setOccasion] = useState<OccasionInput>(() => {
    const d = loadDraft();
    if (!d) return DEFAULT_OCCASION;
    const o = d.occasion;
    const weatherLabels = WEATHER.map((w) => w.label);
    return {
      event: typeof o.event === "string" ? o.event : "",
      dressCode: typeof o.dressCode === "string" ? o.dressCode : DEFAULT_OCCASION.dressCode,
      weather: Array.isArray(o.weather) ? o.weather.map(String).filter((w) => weatherLabels.includes(w)) : [],
      vibe: Array.isArray(o.vibe) ? o.vibe.map(String) : DEFAULT_OCCASION.vibe,
    };
  });
  const [outfits, setOutfits] = useState<string[]>(() => {
    const d = loadDraft();
    return d && Array.isArray(d.outfits) && d.outfits.length >= 2 ? d.outfits.map(String) : DEFAULT_OUTFITS;
  });

  // Persist the draft on every edit.
  useEffect(() => {
    saveDraft({ occasion, outfits });
  }, [occasion, outfits]);

  const patchOccasion = (patch: Partial<OccasionInput>) => setOccasion((o) => ({ ...o, ...patch }));

  const validOutfits: Outfit[] = outfits
    .map((description, i) => ({ id: OUTFIT_IDS[i] ?? "e", label: outfitLabel(OUTFIT_IDS[i] ?? "e"), description: description.trim() }))
    .filter((o) => o.description.length > 0);

  const canRun = occasion.event.trim().length > 0 && validOutfits.length >= 2 && !busy;

  const run = useCallback(async () => {
    if (!canRun) {
      setFormError(
        occasion.event.trim().length === 0
          ? "Tell me what you're going to — that's the one field I need."
          : "Give me at least two outfits to choose between.",
      );
      return;
    }
    setFormError(null);
    setError(null);
    setBusy(true);
    setChangeResult(null);
    try {
      const config = getConfig();
      const result = await evaluateOutfits(config, occasion, validOutfits);
      setOutcome(result);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }, [canRun, occasion, validOutfits]);

  const submitChange = useCallback(
    async (text: string) => {
      if (!outcome) return;
      const winner = outcome.outfits.find((o) => o.id === outcome.winnerId);
      if (!winner) return;
      setChangeBusy(true);
      setChangeError(null);
      try {
        const config = getConfig();
        const verdict = await evaluateChange(config, occasion, winner, text);
        setChangeResult({ outfitId: winner.id, headline: verdict.headline, verdict: verdict.verdict });
      } catch (err) {
        setChangeError(err instanceof Error ? err.message : "Could not judge that change. Try again.");
      } finally {
        setChangeBusy(false);
      }
    },
    [outcome, occasion],
  );

  const loadExample = useCallback(() => {
    setOccasion(EXAMPLE.occasion);
    setOutfits([...EXAMPLE.outfits]);
  }, []);

  const startOver = () => {
    setOutcome(null);
    setChangeResult(null);
    setError(null);
    setFormError(null);
  };

  const masthead = (
    <>
      <header className="animate-fade-up">
        <h1 className="mt-4 font-display text-[17vw] font-light leading-[0.9] tracking-[-0.03em] sm:text-[9vw] lg:mt-6 lg:text-[min(7.2vw,108px)]">
          What Would <span className="text-accent">Jev</span> Wear?
        </h1>
        <p className="mt-5 max-w-xl font-display text-[17px] font-light italic leading-snug text-ink-soft lg:text-xl">
          Type the occasion, list what you could wear, and let Jev decide. It answers in one call — every
          question at once.
        </p>
      </header>

      <div className="mt-8">
        <Rule className="border-ink" />
        <div className="mt-[3px]">
          <Rule />
        </div>
      </div>
    </>
  );

  const footer = (
    <footer className="mt-20">
      <Rule />
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-5">
        <p className="micro text-faint">What Would Jev Wear? · decided by Jev, System One</p>
        <p className="micro text-faint tnum">
          {outcome ? `Decided by ${outcome.model} · ${outcome.usage.input_tokens + outcome.usage.output_tokens} tokens` : "No account · nothing to configure"}
        </p>
      </div>
    </footer>
  );

  return (
    <div className="min-h-screen bg-paper">
      <div className="mx-auto w-full max-w-7xl px-5 pb-4 sm:px-8 lg:px-14">
        {masthead}

        {outcome ? (
          <main className="mt-12">
            <ResultsPanel outcome={outcome} onChangeAction={() => setChangeOpen(true)} onStartOver={startOver} />
          </main>
        ) : (
          <main className="mt-10 lg:mt-14 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-x-10">
            <section className="lg:col-start-1">
              <div className="lg:pr-2">
                <div className="flex items-center gap-4">
                  <span className="micro shrink-0 text-accent">01</span>
                  <h2 className="shrink-0 font-display text-[15px] font-medium tracking-tight">The occasion</h2>
                  <Rule className="min-w-6 flex-1" />
                </div>
                <OccasionForm occasion={occasion} onChange={patchOccasion} disabled={busy} />
              </div>
            </section>

            <div className="hidden lg:block">
              <div className="h-full w-px bg-line" />
            </div>

            <section className="mt-12 lg:col-start-3 lg:mt-0">
              <OutfitInput outfits={outfits} onChange={setOutfits} onExample={loadExample} disabled={busy} />
            </section>
          </main>
        )}

        {!outcome && (
          <div className="pb-4">
            <Rule className="hidden lg:block" />
            <div className="space-y-4 lg:mt-8 lg:flex lg:flex-col lg:items-center">
              {formError && <p className="font-display text-[15px] italic text-accent-deep">{formError}</p>}
              {error && <p className="border-l-2 border-accent pl-4 font-display text-[15px] italic leading-relaxed text-accent-deep">{error}</p>}
              <button
                type="button"
                onClick={run}
                disabled={!canRun}
                className="w-full bg-ink py-4 micro text-paper transition-colors duration-200 hover:bg-accent disabled:opacity-25 lg:w-auto lg:px-24 lg:py-5"
              >
                {busy ? "Reading the room…" : "Decide what to wear"}
              </button>
              <p className="micro text-center text-faint">
                {busy ? "One Jev call — every question in parallel" : "One tap · no account · nothing to configure"}
              </p>
            </div>
          </div>
        )}

        {footer}
      </div>

      <ChangeDialog
        open={changeOpen}
        winner={outcome ? outcome.outfits.find((o) => o.id === outcome.winnerId) ?? null : null}
        busy={changeBusy}
        error={changeError}
        result={changeResult}
        onClose={() => setChangeOpen(false)}
        onSubmit={submitChange}
      />
    </div>
  );
}
