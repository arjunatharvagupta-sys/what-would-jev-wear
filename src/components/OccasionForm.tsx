import { Field, Kicker, Tag, Rule } from "./ui";
import { DRESS_CODES, WEATHER, VIBES } from "../lib/presets";
import type { OccasionInput } from "../lib/domain";

type Props = {
  occasion: OccasionInput;
  onChange: (patch: Partial<OccasionInput>) => void;
  disabled?: boolean;
};

function toggle(list: string[], label: string): string[] {
  return list.includes(label) ? list.filter((l) => l !== label) : [...list, label];
}

/** Thermometers first, then conditions — a quick visual scan, and the
 *  serialized weather_context reads naturally for Jev. */
const WEATHER_ORDER = [
  "30°C+ / 86°F+",
  "20–29°C / 68–84°F",
  "10–19°C / 50–67°F",
  "0–9°C / 32–49°F",
  "Below 0°C / 32°F",
];
function sortWeather(labels: string[]): string[] {
  return [...labels].sort((a, b) => {
    const ai = WEATHER_ORDER.indexOf(a);
    const bi = WEATHER_ORDER.indexOf(b);
    return (ai === -1 ? WEATHER_ORDER.length : ai) - (bi === -1 ? WEATHER_ORDER.length : bi);
  });
}

function TagRow({
  items,
  selected,
  onToggle,
}: {
  items: { id: string; label: string; hint?: string }[];
  selected: string[];
  onToggle: (label: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2.5">
      {items.map((item) => (
        <Tag
          key={item.id}
          label={item.label}
          title={item.hint}
          selected={selected.includes(item.label)}
          onToggle={() => onToggle(item.label)}
        />
      ))}
    </div>
  );
}

export function OccasionForm({ occasion, onChange, disabled }: Props) {
  return (
    <fieldset disabled={disabled} className="space-y-9 disabled:opacity-50 lg:space-y-10">
      <Field label="What are you going to?" htmlFor="event">
        <input
          id="event"
          className="editorial-input w-full pb-2.5 text-xl tracking-tight sm:text-2xl lg:text-3xl lg:pb-3"
          placeholder="Dinner at a nice-but-not-stuffy Italian place, 8pm"
          value={occasion.event}
          onChange={(e) => onChange({ event: e.target.value })}
          autoComplete="off"
        />
      </Field>

      <div className="space-y-3">
        <Kicker>Dress code</Kicker>
        <TagRow
          items={DRESS_CODES}
          selected={occasion.dressCode ? [occasion.dressCode] : []}
          onToggle={(label) => onChange({ dressCode: occasion.dressCode === label ? "" : label })}
        />
      </div>

      <div className="space-y-3">
        <Kicker>
          Weather <span className="ml-2 tracking-[0.1em] text-faint">/ optional</span>
        </Kicker>
        <TagRow items={WEATHER} selected={occasion.weather} onToggle={(label) => onChange({ weather: sortWeather(toggle(occasion.weather, label)) })} />
      </div>

      <div className="space-y-3">
        <Kicker>
          Vibe you want to give off <span className="ml-2 tracking-[0.1em] text-faint">/ optional</span>
        </Kicker>
        <TagRow items={VIBES} selected={occasion.vibe} onToggle={(label) => onChange({ vibe: toggle(occasion.vibe, label) })} />
      </div>

      <Rule />
    </fieldset>
  );
}
