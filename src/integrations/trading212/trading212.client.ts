import { ServiceUnavailableError, UpstreamError } from "#errors/app-error.js";
import type {
  T212AccountCash,
  T212AccountInfo,
  T212Position,
} from "./trading212.types.js";

const BASE_URLS = {
  demo: "https://demo.trading212.com/api/v0",
  live: "https://live.trading212.com/api/v0",
} as const;

export interface Trading212ClientOptions {
  environment: keyof typeof BASE_URLS;
  apiKey?: string | undefined;
  apiSecret?: string | undefined;
  timeoutMs: number;
  /** Injectable for tests. */
  fetchFn?: typeof fetch;
}

/**
 * Thin, typed wrapper around the Trading 212 REST API.
 * All HTTP details (auth, timeouts, error mapping) live here so the rest of
 * the app only deals with plain typed methods.
 */
export function createTrading212Client(options: Trading212ClientOptions) {
  const baseUrl = BASE_URLS[options.environment];
  const fetchFn = options.fetchFn ?? fetch;

  function authHeader(): string {
    if (!options.apiKey) {
      throw new ServiceUnavailableError(
        "Trading 212 API key is not configured (set T212_API_KEY)",
      );
    }
    // Keys issued with a secret use Basic auth; legacy keys are sent as-is.
    return options.apiSecret
      ? `Basic ${Buffer.from(`${options.apiKey}:${options.apiSecret}`).toString("base64")}`
      : options.apiKey;
  }

  async function request<T>(path: string): Promise<T> {
    const url = `${baseUrl}${path}`;
    let response: Response;

    try {
      response = await fetchFn(url, {
        headers: { Authorization: authHeader(), Accept: "application/json" },
        signal: AbortSignal.timeout(options.timeoutMs),
      });
    } catch (cause) {
      if (cause instanceof ServiceUnavailableError) throw cause;
      throw new UpstreamError(`Trading 212 request failed: GET ${path}`, {
        cause,
      });
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      const reason =
        response.status === 401 || response.status === 403
          ? "credentials were rejected"
          : response.status === 429
            ? "rate limit exceeded"
            : `responded with HTTP ${response.status}`;
      throw new UpstreamError(`Trading 212 ${reason}: GET ${path}`, {
        details: { upstreamStatus: response.status },
        cause: body,
      });
    }

    return (await response.json()) as T;
  }

  return {
    getAccountInfo: () => request<T212AccountInfo>("/equity/account/info"),
    getAccountCash: () => request<T212AccountCash>("/equity/account/cash"),
    getOpenPositions: () => request<T212Position[]>("/equity/portfolio"),
  };
}

export type Trading212Client = ReturnType<typeof createTrading212Client>;
