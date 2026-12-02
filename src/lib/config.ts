/**
 * Runtime + build-time configuration.
 *
 * The client always POSTs to the relative `/ask` route:
 *   - Development: Vite's dev proxy (vite.config.ts) forwards /ask to TypeSafe,
 *     forwarding the browser's own Authorization header (the hardcoded key).
 *   - here.now:    the site's `.herenow/proxy.json` forwards /ask to TypeSafe and
 *                  injects `Authorization: Bearer ${TYPESAFE_API_KEY}` server-side,
 *                  so the key never has to ship to visitors (no browser auth header
 *                  is sent, and TypeSafe's CORS allowlist never comes into play).
 *
 * Order for the local key (unused on here.now):
 *   1. window.__TYPESAFE_CONFIG__.apiKey
 *   2. import.meta.env.VITE_TYPESAFE_API_KEY
 *   3. HARDCODED_API_KEY below
 */
import type { TypeSafeConfig } from "./typesafe";

declare global {
  interface Window {
    __TYPESAFE_CONFIG__?: { apiKey?: string; baseUrl?: string; model?: string; endpoint?: string };
  }
}

/** ⬇︎ PASTE YOUR TYPESAFE API KEY HERE (used in local dev only) ⬇︎ */
const HARDCODED_API_KEY = "apikey_2174522aececf4914eb28c999e0af3ad0288_dcacc64da4ca07026dafb14522dbcc5e913a538bf548d6220f6ea007de08e587";

const envApiKey = (import.meta.env.VITE_TYPESAFE_API_KEY as string | undefined) ?? "";

export function getConfig(): TypeSafeConfig {
  const injected = typeof window !== "undefined" ? window.__TYPESAFE_CONFIG__ : undefined;
  const isLocal = typeof location !== "undefined" && ["localhost", "127.0.0.1"].includes(location.hostname);
  const apiKey = injected?.apiKey || envApiKey || HARDCODED_API_KEY || "";
  const model = injected?.model ?? "jev-latest";

  if (!apiKey) {
    throw new Error(
      "Missing TypeSafe API key. Paste it into src/lib/config.ts (HARDCODED_API_KEY), set VITE_TYPESAFE_API_KEY, or inject window.__TYPESAFE_CONFIG__ before the bundle loads.",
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
