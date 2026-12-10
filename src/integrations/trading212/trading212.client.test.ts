import { describe, expect, it, vi } from "vitest";
import { ServiceUnavailableError, UpstreamError } from "#errors/app-error.js";
import { createTrading212Client } from "./trading212.client.js";

function fakeFetch(status: number, body: unknown) {
  return vi.fn<typeof fetch>(async () =>
    Promise.resolve(new Response(JSON.stringify(body), { status })),
  );
}

const baseOptions = { environment: "demo" as const, timeoutMs: 1_000 };

describe("trading212 client", () => {
  it("calls the demo API with a legacy key as-is", async () => {
    const fetchFn = fakeFetch(200, { id: 1, currencyCode: "GBP" });
    const client = createTrading212Client({ ...baseOptions, apiKey: "KEY", fetchFn });

    await expect(client.getAccountInfo()).resolves.toEqual({
      id: 1,
      currencyCode: "GBP",
    });

    const [url, init] = fetchFn.mock.calls[0] ?? [];
    expect(url).toBe("https://demo.trading212.com/api/v0/equity/account/info");
    expect((init?.headers as Record<string, string>).Authorization).toBe("KEY");
  });

  it("uses Basic auth when a secret is configured", async () => {
    const fetchFn = fakeFetch(200, []);
    const client = createTrading212Client({
      ...baseOptions,
      environment: "live",
      apiKey: "KEY",
      apiSecret: "SECRET",
      fetchFn,
    });

    await client.getOpenPositions();

    const [url, init] = fetchFn.mock.calls[0] ?? [];
    expect(url).toBe("https://live.trading212.com/api/v0/equity/portfolio");
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      `Basic ${Buffer.from("KEY:SECRET").toString("base64")}`,
    );
  });

  it("returns 503 without calling the API when no key is configured", async () => {
    const fetchFn = fakeFetch(200, {});
    const client = createTrading212Client({ ...baseOptions, fetchFn });

    await expect(client.getAccountCash()).rejects.toBeInstanceOf(ServiceUnavailableError);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it.each([
    [401, "credentials were rejected"],
    [429, "rate limit exceeded"],
    [500, "responded with HTTP 500"],
  ])("maps HTTP %i to an UpstreamError (%s)", async (status, reason) => {
    const client = createTrading212Client({
      ...baseOptions,
      apiKey: "KEY",
      fetchFn: fakeFetch(status, {}),
    });

    const error = await client.getAccountCash().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UpstreamError);
    expect((error as UpstreamError).message).toContain(reason);
    expect((error as UpstreamError).details).toEqual({ upstreamStatus: status });
  });

  it("maps network failures to an UpstreamError", async () => {
    const client = createTrading212Client({
      ...baseOptions,
      apiKey: "KEY",
      fetchFn: vi.fn<typeof fetch>(async () =>
        Promise.reject(new TypeError("fetch failed")),
      ),
    });

    await expect(client.getAccountInfo()).rejects.toBeInstanceOf(UpstreamError);
  });
});
