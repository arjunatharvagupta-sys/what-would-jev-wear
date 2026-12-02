/** Draft persistence. No backend — the last inputs live in localStorage. */

import type { OccasionInput } from "./domain";

const KEY = "wsiw:draft:v1";

export type Draft = {
  occasion: OccasionInput;
  outfits: string[];
};

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Draft;
    if (!parsed || typeof parsed !== "object" || !parsed.occasion) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveDraft(draft: Draft): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    /* private mode, quota — drafting is best-effort */
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
