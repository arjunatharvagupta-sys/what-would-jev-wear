import { describe, expect, it, vi } from "vitest";
import { evaluate, TypeSafeError, backoffDelays } from "../src/lib/typesafe";

const config = { apiKey: "test-key", baseUrl: "", model: "jev-latest" };

function okResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200 });
}

describe("evaluate", () => {
  it("posts state, model, and questions to /v1/systemone with bearer auth", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(okResponse({ model: "jev-1", answers: {}, usage: {} }));
    await evaluate(config, { state: { hello: true }, model: "jev-latest", questions: {} }, { fetchImpl, retries: 0 });
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toContain("/v1/systemone");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer test-key");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("jev-latest");
    expect(body.state).toEqual({ hello: true });
  });

  it("retries on 429 and then succeeds", async () => {
    const responses = [new Response("{}", { status: 429 }), okResponse({ model: "jev-1", answers: {}, usage: {} })];
    const fetchImpl = vi.fn().mockImplementation(() => Promise.resolve(responses.shift()!));
    const sleepImpl = vi.fn().mockResolvedValue(undefined);
    const res = await evaluate(config, { state: {}, questions: {} }, { fetchImpl, sleepImpl, retries: 2 });
    expect(res.model).toBe("jev-1");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(sleepImpl).toHaveBeenCalled();
  });

  it("does not retry on 401", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 401 }));
    const sleepImpl = vi.fn().mockResolvedValue(undefined);
    await expect(evaluate(config, { state: {}, questions: {} }, { fetchImpl, sleepImpl, retries: 3 })).rejects.toThrow(/401/);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("gives up after the retry budget on repeated 429s", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}", { status: 429 }));
    const sleepImpl = vi.fn().mockResolvedValue(undefined);
    await expect(evaluate(config, { state: {}, questions: {} }, { fetchImpl, sleepImpl, retries: 2 })).rejects.toBeInstanceOf(TypeSafeError);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("surfaces 422 detail in the error message", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: { message: "questions is required" } }), { status: 422 }),
    );
    await expect(evaluate(config, { state: {}, questions: {} }, { fetchImpl, retries: 0 })).rejects.toThrow(/questions is required/);
  });
});

describe("backoffDelays", () => {
  it("grows exponentially with jitter", () => {
    const delays = backoffDelays(3);
    expect(delays.length).toBe(3);
    expect(delays[0]!).toBeGreaterThanOrEqual(500);
    expect(delays[1]!).toBeGreaterThanOrEqual(1000);
    expect(delays[2]!).toBeGreaterThanOrEqual(2000);
    expect(delays.every((d) => d <= 500 * 2 ** delays.indexOf(d) + 250)).toBe(true);
  });
});
