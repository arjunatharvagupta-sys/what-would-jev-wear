import type { ReactNode } from "react";

/** Tiny sans-voice label — the only sans on the page. */
export function Kicker({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`micro text-mute ${className}`}>{children}</div>;
}

export function Field({
  label,
  optional,
  children,
  htmlFor,
}: {
  label: string;
  optional?: boolean;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={htmlFor} className="micro text-ink-soft">
          {label}
        </label>
        {optional && <span className="micro text-faint">Optional</span>}
      </div>
      {children}
    </div>
  );
}

/**
 * Typographic tag — no pill, no chrome. Selected is set in ink; unselected
 * is a quiet italic serif suggestion joined by interpuncts.
 */
export function Tag({
  label,
  selected,
  onToggle,
  title,
}: {
  label: string;
  selected: boolean;
  onToggle: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      title={title}
      onClick={onToggle}
      className={`font-display text-[17px] leading-tight tracking-tight transition-colors duration-200 lg:text-[19px] ${
        selected ? "text-ink" : "text-faint italic hover:text-ink-soft"
      }`}
    >
      {selected ? label : `· ${label}`}
    </button>
  );
}

export function Rule({ className = "" }: { className?: string }) {
  return <hr className={`border-0 border-t border-line ${className}`} />;
}

/**
 * Editorial section heading, used identically for every numbered section:
 * tiny sans numeral, serif title, italic hint, hairline rule to the edge.
 */
export function SectionHead({
  n,
  title,
  hint,
  right,
}: {
  n: string;
  title: string;
  hint?: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-4">
      <span className="micro shrink-0 text-accent">{n}</span>
      <h2 className="shrink-0 font-display text-[15px] font-medium tracking-tight lg:text-base">{title}</h2>
      {hint && <span className="hidden shrink-0 font-display text-[14px] italic text-mute sm:inline">— {hint}</span>}
      <Rule className="min-w-6 flex-1" />
      {right}
    </div>
  );
}
