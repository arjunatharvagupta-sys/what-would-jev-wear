import { afterEach, describe, expect, it, vi } from "vitest";

function setHost(hostname: string) {
  Object.defineProperty(globalThis, "location", {
    value: { hostname },
    configurable: true,
    writable: true,
  });
}

async function getConfig() {
  vi.resetModules();
  const mod = await import("../src/lib/config");
  return mod.getConfig();
}

describe("getConfig key handling", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses a real key in local development", async () => {
    setHost("localhost");
    vi.stubEnv("VITE_TYPESAFE_API_KEY", "apikey_0123456789abcdef");
    await expect(getConfig()).resolves.toMatchObject({
      apiKey: "apikey_0123456789abcdef",
    });
  });

  it("treats the placeholder from .env.example as no key", async () => {
    setHost("localhost");
    vi.stubEnv("VITE_TYPESAFE_API_KEY", "apikey_YOUR_KEY_HERE");
    await expect(getConfig()).rejects.toThrow(/Missing TypeSafe API key/);
  });

  it("throws on localhost when no key is configured", async () => {
    setHost("127.0.0.1");
    vi.stubEnv("VITE_TYPESAFE_API_KEY", "");
    await expect(getConfig()).rejects.toThrow(/Missing TypeSafe API key/);
  });

  it("sends no key when deployed, leaving it to the /ask proxy", async () => {
    setHost("what-would-jev-wear.here.now");
    vi.stubEnv("VITE_TYPESAFE_API_KEY", "");
    await expect(getConfig()).resolves.toMatchObject({ apiKey: "" });
  });
});
