/**
 * Presets: the pre-filled world. The user types as little as possible —
 * every chip below is a sensible default they can tap or ignore.
 */

export type Preset = { id: string; label: string; hint?: string };

export const OCCASIONS: Preset[] = [
  { id: "dinner", label: "Dinner out", hint: "a restaurant reservation, nothing formal" },
  { id: "date", label: "First date", hint: "drinks or dinner, first impressions matter" },
  { id: "wedding", label: "Wedding guest", hint: "ceremony and reception, dressed up but not the center of attention" },
  { id: "work", label: "Work thing", hint: "office, clients, presentation, or a work social" },
  { id: "drinks", label: "Drinks", hint: "a bar or lounge with friends" },
  { id: "party", label: "Party", hint: "a birthday, house party, or a night out dancing" },
  { id: "brunch", label: "Brunch", hint: "weekend daylight, relaxed but put-together" },
  { id: "gallery", label: "Gallery / opening", hint: "art, fashion, or design crowd" },
  { id: "interview", label: "Interview", hint: "you want competence with personality" },
  { id: "fancy", label: "Formal event", hint: "black tie optional, gala, or formal dinner" },
];

export const DRESS_CODES: Preset[] = [
  { id: "casual", label: "Casual" },
  { id: "smart-casual", label: "Smart casual" },
  { id: "business-casual", label: "Business casual" },
  { id: "cocktail", label: "Cocktail" },
  { id: "formal", label: "Formal / black tie" },
  { id: "festival", label: "Festival" },
  { id: "unspecified", label: "No dress code" },
];

/**
 * Weather options. Concrete enough to reason about — degree ranges first,
 * then the conditions that actually change what you wear. Labels are the
 * stored values; the example scenario must use them verbatim.
 */
export const WEATHER: Preset[] = [
  { id: "hot", label: "30°C+ / 86°F+", hint: "hot day, seek shade and linen" },
  { id: "warm", label: "20–29°C / 68–84°F", hint: "warm day, short sleeves fine" },
  { id: "mild", label: "10–19°C / 50–67°F", hint: "mild, a light layer is enough" },
  { id: "cold", label: "0–9°C / 32–49°F", hint: "cold, coat weather" },
  { id: "freezing", label: "Below 0°C / 32°F", hint: "freezing, serious outerwear" },
  { id: "light-rain", label: "Light rain", hint: "drizzle or scattered showers" },
  { id: "heavy-rain", label: "Heavy rain", hint: "downpour, proper waterproofs" },
  { id: "snow", label: "Snow", hint: "snow or sleet on the ground" },
  { id: "windy", label: "Windy", hint: "strong wind, light fabrics and hats misbehave" },
  { id: "humidity", label: "High humidity", hint: "muggy air, breathability matters" },
  { id: "indoor", label: "Indoor only", hint: "indoors the whole time, climate controlled" },
  { id: "in-out", label: "In & out", hint: "moving between indoors and outdoors" },
];

export const VIBES: Preset[] = [
  { id: "effortless", label: "Effortless", hint: "looks unplanned but lands perfectly" },
  { id: "polished", label: "Polished", hint: "crisp, intentional, nothing out of place" },
  { id: "relaxed", label: "Relaxed", hint: "low-key, comfortable, easy" },
  { id: "creative", label: "Creative", hint: "interesting pieces, a point of view" },
  { id: "sharp", label: "Sharp", hint: "clean lines, tailored, assured" },
  { id: "understated", label: "Understated", hint: "quiet, minimal, no logos shouting" },
  { id: "bold", label: "Bold", hint: "turns heads for the right reasons" },
  { id: "romantic", label: "Romantic", hint: "soft, warm, a little disarming" },
];
