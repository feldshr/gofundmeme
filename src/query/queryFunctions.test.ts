import { afterEach, describe, expect, it, vi } from "vitest";
import { getTokenUsdRate } from "./queryFunctions";

describe("getTokenUsdRate", () => {
  const MINT = "So11111111111111111111111111111111111111112"; // wSOL
  const OTHER = "E1jCTXdkJRWbZ8Wf7k1pV7yX6v3YyfVq5xWvJJDHpump"; // the other token

  // Replaces the global `fetch` with a spy that answers `body` as JSON.
  const mockFetch = (body: unknown, init?: ResponseInit) => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json(body, init));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };

  afterEach(() => {
    // Give the real `fetch` back, so other tests are not affected.
    vi.unstubAllGlobals();
  });

  it("returns priceUsd of a pair where the token is the base", async () => {
    mockFetch({
      pairs: [
        {
          baseToken: { address: MINT },
          quoteToken: { address: OTHER },
          priceUsd: "138.5",
          priceNative: "1",
          liquidity: { usd: 1_000_000 },
        },
      ],
    });

    const result = await getTokenUsdRate(MINT);

    expect(result).toBe(138.5);
  });

  it("returns null when no pairs are found", async () => {
    mockFetch({
      pairs: null,
    });

    const result = await getTokenUsdRate(MINT);

    expect(result).toBeNull();
  });

  it("rejects with an error when the API returns a rate limit error", async () => {
    mockFetch(null, { status: 429 }); // simulate rate limit

    await expect(getTokenUsdRate(MINT)).rejects.toThrow(
      "DexScreener request failed: HTTP 429",
    );
  });

  it("requests the token's DexScreener URL", async () => {
    const fetchMock = mockFetch({ pairs: [] });

    await getTokenUsdRate(MINT);

    expect(fetchMock).toHaveBeenCalledWith(
      `https://api.dexscreener.com/latest/dex/tokens/${MINT}`,
    );
  });

  it("picks the most liquid pair where the token is the base", async () => {
    mockFetch({
      pairs: [
        {
          baseToken: { address: MINT },
          quoteToken: { address: OTHER },
          priceUsd: "100",
          priceNative: "1",
          liquidity: { usd: 1_000 },
        },
        {
          baseToken: { address: MINT },
          quoteToken: { address: OTHER },
          priceUsd: "138.5",
          priceNative: "1",
          liquidity: { usd: 1_000_000 },
        },
      ],
    });

    const result = await getTokenUsdRate(MINT);

    expect(result).toBe(138.5);
  });

  it("derives the price from a pair where the token is the quote", async () => {
    mockFetch({
      pairs: [
        {
          baseToken: { address: OTHER },
          quoteToken: { address: MINT },
          priceUsd: "0.0029",
          priceNative: "0.000021",
          liquidity: { usd: 1_000 },
        },
      ],
    });

    const result = await getTokenUsdRate(MINT);

    expect(result).toBeCloseTo(138.1, 1);
  });

  it("returns base price when the token is listed as both base and quote", async () => {
    mockFetch({
      pairs: [
        {
          baseToken: { address: OTHER },
          quoteToken: { address: MINT },
          priceUsd: "0.0029",
          priceNative: "0.000021",
          liquidity: { usd: 1_000_000 },
        },
        {
          baseToken: { address: MINT },
          quoteToken: { address: OTHER },
          priceUsd: "0.0032",
          priceNative: "0.000018",
          liquidity: { usd: 1_000 },
        },
      ],
    });

    const result = await getTokenUsdRate(MINT);

    expect(result).toBe(0.0032);
  });

  it("skips pairs with a zero price", async () => {
    mockFetch({
      pairs: [
        {
          baseToken: { address: MINT },
          quoteToken: { address: OTHER },
          priceUsd: "0",
          priceNative: "0.000018",
          liquidity: { usd: 1_000_000 },
        },
        {
          baseToken: { address: MINT },
          quoteToken: { address: OTHER },
          priceUsd: "0.0032",
          priceNative: "0.000018",
          liquidity: { usd: 1_000 },
        },
      ],
    });

    const result = await getTokenUsdRate(MINT);

    expect(result).toBe(0.0032);
  });

  it("returns null when no valid pairs are found", async () => {
    mockFetch({
      pairs: [
        {
          baseToken: { address: MINT },
          quoteToken: { address: OTHER },
          priceUsd: "0",
          priceNative: "0.000018",
          liquidity: { usd: 1_000_000 },
        },
        {
          baseToken: { address: MINT },
          quoteToken: { address: OTHER },
          priceUsd: "0",
          priceNative: "0.000018",
          liquidity: { usd: 1_000 },
        },
      ],
    });

    const result = await getTokenUsdRate(MINT);

    expect(result).toBeNull();
  });
});
