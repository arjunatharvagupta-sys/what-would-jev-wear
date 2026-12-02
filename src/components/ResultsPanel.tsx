import type { EvaluatableOutfit, Outcome } from "../lib/domain";
import { rankedOutfits, scoreWord, withPeriod } from "../lib/format";
import { Kicker, Rule } from "./ui";

type Props = {
  outcome: Outcome;
  onChangeAction: () => void;
  onStartOver: () => void;
};

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** The score rail as a "measurement" — 0 dots filled out of 6, with a word. */
function ScoreLine({ label, kind, value }: { label: string; kind: "occasion" | "dressCode" | "weather" | "vibe"; value: number | null }) {
  const max = kind === "occasion" || kind === "dressCode" ? 6 : 5;
  const filled = Math.max(0, Math.min(max, Math.round(value ?? 0)));
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="micro text-faint">{label}</span>
      <span className="flex items-baseline gap-3">
        <span aria-hidden className="flex items-center gap-[3px]">
          {Array.from({ length: max }, (_, i) => (
            <span key={i} className={`h-[5px] w-[5px] rounded-full ${i < filled ? "bg-ink" : "bg-line"}`} />
          ))}
        </span>
        <span className="w-[72px] text-right font-display text-[13px] italic leading-tight text-ink-soft">
          {scoreWord(kind, value)}
        </span>
      </span>
    </div>
  );
}

function Measurements({ winner }: { winner: EvaluatableOutfit }) {
  return (
    <div className="space-y-2.5">
      <ScoreLine label="The occasion" kind="occasion" value={winner.fit.occasion} />
      <ScoreLine label="Dress code" kind="dressCode" value={winner.fit.dressCode} />
      {winner.fit.weather !== null && <ScoreLine label="Weather" kind="weather" value={winner.fit.weather} />}
      {winner.fit.vibe !== null && <ScoreLine label="Vibe" kind="vibe" value={winner.fit.vibe} />}
      <div className="flex items-baseline justify-between gap-4 pt-1">
        <span className="micro text-faint">Confidence</span>
        <span className="font-display text-[13px] italic leading-tight text-ink-soft">{pct(winner.confidence)}</span>
      </div>
    </div>
  );
}

/**
 * The verdict screen: headline, ranked bars, actions. Animations are plain
 * time-based CSS (not rAF-driven) so they complete even when the tab is
 * backgrounded. On large screens the winner's score rail sits fixed at the
 * right edge — a magazine measurements box alongside the big headline.
 */
export function ResultsPanel({ outcome, onChangeAction, onStartOver }: Props) {
  const ranked = rankedOutfits(outcome);
  const winner = outcome.outfits.find((o) => o.id === outcome.winnerId)!;
  const long = winner.description.trim().length > 42;

  return (
    <section className="animate-fade-up lg:grid lg:grid-cols-[1fr_auto] lg:items-start lg:gap-x-14">
      <div className="flex items-center gap-4 lg:col-start-1">
        <Kicker className="text-accent">The verdict</Kicker>
        <Rule className="flex-1" />
      </div>

      <h1
        className={`mt-5 font-display font-light tracking-tight text-ink lg:col-start-1 ${
          long ? "text-4xl leading-[1.1] sm:text-6xl" : "text-6xl leading-[1.02] sm:text-8xl"
        }`}
      >
        Wear {withPeriod(winner.description.trim())}
      </h1>

      {/* The measurements: fixed at the right edge on desktop, inline below the bars on small screens. */}
      <div className="mt-8 hidden border-l border-line pl-8 lg:sticky lg:top-14 lg:col-start-2 lg:row-span-2 lg:mt-0 lg:block lg:w-64">
        <p className="micro mb-5 text-ink-soft">Measurements — {winner.label}</p>
        <Measurements winner={winner} />
      </div>

      <div className="mt-12 space-y-7 lg:col-start-1">
        {ranked.map((o, i) => (
          <div key={o.id} className="animate-fade-up" style={{ animationDelay: `${0.15 + i * 0.07}s` }}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="flex min-w-0 items-baseline gap-3">
                <span className="shrink-0 font-display text-[15px] font-light italic text-faint tnum">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`font-display text-[17px] leading-snug tracking-tight sm:text-xl ${
                    o.id === outcome.winnerId ? "text-ink" : "text-ink-soft"
                  }`}
                >
                  {o.description.trim()}
                  {o.flagged && <span className="ml-2 font-display text-[14px] italic text-accent">— one issue</span>}
                </span>
              </span>
              <span className="micro shrink-0 text-mute tnum">{pct(o.winProbability)}</span>
            </div>
            <div className="mt-2 h-px w-full bg-line">
              {/* Absolute scale out of 100: a 50% bar is half-full. Static widths. */}
              <div
                className={`origin-left animate-grow-x ${o.id === outcome.winnerId ? "h-[3px] -translate-y-[1px] bg-accent" : "h-px bg-ink"}`}
                style={{ width: `${o.winProbability * 100}%`, animationDelay: `${0.25 + i * 0.07}s` }}
              />
            </div>
          </div>
        ))}

        {/* Small screens: the measurements print under the field. */}
        <div className="border-t border-line pt-5 lg:hidden">
          <p className="micro mb-4 text-ink-soft">Measurements — {winner.label}</p>
          <Measurements winner={winner} />
        </div>
      </div>

      <Rule className="mt-12 lg:col-start-1" />

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-4 lg:col-start-1">
        <button
          type="button"
          onClick={onChangeAction}
          className="font-display text-2xl font-light italic tracking-tight text-ink underline decoration-accent decoration-1 underline-offset-8 transition-colors hover:text-accent sm:text-3xl"
        >
          What would you change?
        </button>
        <button type="button" onClick={onStartOver} className="micro text-mute transition-colors hover:text-ink">
          Start over
        </button>
      </div>
    </section>
  );
}
