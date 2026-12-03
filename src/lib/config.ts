/**
 * Runtime + build-time configuration.
 *
 * The client always POSTs to the relative `/ask` route:
 *   - Development: Vite's dev proxy (vite.config.ts) forwards /ask to TypeSafe,
 *     forwarding the browser's own Authorization header (from VITE_TYPESAFE_API_KEY).
 *   - here.now:    the site's `.herenow/proxy.json` forwards /ask to TypeSafe and
 *                  injects `Authorization: Bearer ${TYPESAFE_API_KEY}` server-side,
 *                  so the key never has to ship to visitors (no browser auth header
 *                  is sent, and TypeSafe's CORS allowlist never comes into play).
 *
 * Order for the local key (unused on here.now):
 *   1. window.__TYPESAFE_CONFIG__.apiKey
 *   2. import.meta.env.VITE_TYPESAFE_API_KEY
 */
import type { TypeSafeConfig } from "./typesafe";

declare global {
  interface Window {
    __TYPESAFE_CONFIG__?: { apiKey?: string; baseUrl?: string; model?: string; endpoint?: string };
  }
}

const envApiKey = (import.meta.env.VITE_TYPESAFE_API_KEY as string | undefined) ?? "";

// Values that read as placeholders rather than keys (see .env.example). Anything
// matching is treated as "no key", so copying the example file without editing it
// gives a clear error instead of sending the placeholder as a bearer token.
const PLACEHOLDER_PATTERN = /^(apikey_)?YOUR[_-]|^PASTE-|^sk-or-v1-REPLACE/i;

export function getConfig(): TypeSafeConfig {
  const injected = typeof window !== "undefined" ? window.__TYPESAFE_CONFIG__ : undefined;
  const isLocal = typeof location !== "undefined" && ["localhost", "127.0.0.1"].includes(location.hostname);
  const rawKey = (injected?.apiKey || envApiKey || "").trim();
  const apiKey = PLACEHOLDER_PATTERN.test(rawKey) ? "" : rawKey;
  const model = injected?.model ?? "jev-latest";

  // Only local development needs a key in the browser. A deployed build sends no
  // Authorization header at all; the same-origin /ask proxy injects it server-side
  // (see src/lib/typesafe.ts), so an empty key is the correct deployed state.
  if (!apiKey && isLocal) {
    throw new Error(
      "Missing TypeSafe API key. Set VITE_TYPESAFE_API_KEY in a .env file, or inject window.__TYPESAFE_CONFIG__ before the bundle loads.",
    );
  }

  // Development: the Vite dev proxy forwards the browser's Authorization header,
  // so the local key rides along. Deployed: apiKey is withheld — here.now's
  // /ask proxy injects it from the private TYPESAFE_API_KEY variable instead.
  return {
    apiKey: isLocal ? apiKey : "",
    baseUrl: injected?.baseUrl ?? "/api",
    model,
    endpoint: injected?.endpoint ?? "/ask",
  };
}
