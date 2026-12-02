import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ISSUE_ITEM_LABELS, type IssueItem } from "../lib/jev-evaluate";
import { outfitShortTitle, type EvaluatableOutfit } from "../lib/domain";
import { Rule } from "./ui";

type ChangeResult = { outfitId: string; headline: string; verdict: "worse" | "same" | "better" };

type Props = {
  open: boolean;
  winner: EvaluatableOutfit | null;
  busy: boolean;
  error: string | null;
  result: ChangeResult | null;
  onClose: () => void;
  onSubmit: (text: string) => void;
};

const verdictColor =
  (v: ChangeResult["verdict"]) =>
    v === "better" ? "text-good" : v === "worse" ? "text-accent-deep" : "text-ink-soft";

export function ChangeDialog({ open, winner, busy, error, result, onClose, onSubmit }: Props) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setText("");
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open]);

  const suggestion =
    winner?.flagged && winner.issueItem
      ? `Swap ${ISSUE_ITEM_LABELS[winner.issueItem as IssueItem]} to match the rest`
      : "Swap the sneakers for leather";

  const submit = (value: string) => {
    const v = value.trim();
    if (!v) return;
    onSubmit(v);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="What would you change?"
        >
          <motion.div
            className="w-full max-w-lg bg-paper-raised px-6 pb-8 pt-7 shadow-[0_32px_90px_-24px_rgba(22,21,18,0.4)] sm:px-9 lg:px-10"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {result ? (
              <div>
                <div className="flex items-center gap-4">
                  <span className="micro text-accent">The judgment</span>
                  <Rule className="flex-1" />
                </div>
                <p className={`mt-5 font-display text-2xl font-light leading-snug tracking-tight ${verdictColor(result.verdict)}`}>
                  {result.headline}
                </p>
                <div className="mt-8 flex justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="micro bg-ink px-5 py-3 text-paper transition-colors hover:bg-accent"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-4">
                  <span className="micro text-ink-soft">What would you change?</span>
                  <Rule className="flex-1" />
                </div>
                <p className="mt-4 font-display text-[16px] leading-relaxed text-ink-soft">
                  Name one change to{" "}
                  <span className="italic text-ink">{winner ? outfitShortTitle(winner) : "the outfit"}</span> — Jev will
                  tell you if it's worth making.
                </p>

                <form
                  className="mt-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    submit(text);
                  }}
                >
                  <input
                    ref={inputRef}
                    className="editorial-input w-full pb-2.5 text-lg tracking-tight"
                    placeholder={suggestion}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    disabled={busy}
                    autoComplete="off"
                  />
                  <div className="mt-6 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => submit(suggestion)}
                      disabled={busy}
                      className="text-left font-display text-[14px] italic text-mute transition-colors hover:text-accent disabled:opacity-40"
                    >
                      suggest one for me
                    </button>
                    <div className="flex shrink-0 items-center gap-5">
                      <button type="button" onClick={onClose} className="micro text-mute transition-colors hover:text-ink">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={busy || !text.trim()}
                        className="micro bg-ink px-5 py-3 text-paper transition-colors hover:bg-accent disabled:opacity-30"
                      >
                        {busy ? "Judging…" : "Judge it"}
                      </button>
                    </div>
                  </div>
                  {error && <p className="mt-4 text-[13px] text-accent-deep">{error}</p>}
                </form>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
