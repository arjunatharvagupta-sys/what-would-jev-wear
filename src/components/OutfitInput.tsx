import { MAX_OUTFITS, MIN_OUTFITS, outfitLabel } from "../lib/jev-evaluate";
import { OUTFIT_IDS } from "../lib/domain";
import { Rule, SectionHead } from "./ui";

type Props = {
  outfits: string[];
  onChange: (next: string[]) => void;
  onExample: () => void;
  disabled?: boolean;
};

export function OutfitInput({ outfits, onChange, onExample, disabled }: Props) {
  const update = (i: number, value: string) => {
    const next = [...outfits];
    next[i] = value;
    onChange(next);
  };

  const add = () => {
    if (outfits.length < MAX_OUTFITS) onChange([...outfits, ""]);
  };

  const remove = (i: number) => {
    if (outfits.length > MIN_OUTFITS) onChange(outfits.filter((_, idx) => idx !== i));
  };

  const loadExample = () => onExample();

  return (
    <div className="space-y-5 lg:space-y-7">
      <SectionHead
        n="02"
        title="Your outfits"
        hint="two to five options"
        right={
          <button
            type="button"
            onClick={loadExample}
            disabled={disabled}
            className="shrink-0 font-display text-[14px] italic text-mute transition-colors hover:text-accent disabled:opacity-40"
          >
            load the example
          </button>
        }
      />

      <div className="space-y-6 pt-1 lg:space-y-8">
        {outfits.map((value, i) => {
          const id = OUTFIT_IDS[i]!;
          return (
            <div key={i} className="group flex items-start gap-4">
              <span className="w-7 shrink-0 pt-2 text-center font-display text-[15px] font-light italic text-accent">
                {outfitLabel(id).slice(-1)}
              </span>
              <input
                className="editorial-input w-full pb-2.5 text-lg tracking-tight lg:text-2xl"
                placeholder={
                  i === 0
                    ? "White oxford, dark jeans, chukka boots"
                    : i === 1
                      ? "Navy crewneck, grey trousers, white sneakers"
                      : "Describe the outfit in one line"
                }
                value={value}
                onChange={(e) => update(i, e.target.value)}
                disabled={disabled}
                autoComplete="off"
              />
              {outfits.length > MIN_OUTFITS && (
                <button
                  type="button"
                  aria-label={`Remove ${outfitLabel(id)}`}
                  onClick={() => remove(i)}
                  className="mt-2.5 shrink-0 text-faint opacity-0 transition-opacity duration-200 hover:text-accent focus:opacity-100 group-hover:opacity-100"
                >
                  <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <path d="M2 2l10 10M12 2L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {outfits.length < MAX_OUTFITS && (
        <button
          type="button"
          onClick={add}
          disabled={disabled}
          className="font-display text-[15px] italic text-mute transition-colors hover:text-ink disabled:opacity-40"
        >
          + add another option
        </button>
      )}
      <Rule />
    </div>
  );
}
