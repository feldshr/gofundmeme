type DexScreenerPair = {
  baseToken?: { address?: string };
  quoteToken?: { address?: string };
  priceUsd?: string;
  priceNative?: string;
  liquidity?: { usd?: number };
};

/**
 * USD price of a token from DexScreener.
 *
 * `priceUsd` of a pair is the price of its *base* token, so a pair where our
 * token is the quote (common for SOL) cannot be read directly. We prefer the
 * most liquid pair where the token is the base; otherwise we derive the quote
 * price as priceUsd / priceNative from the most liquid pair where it is quote.
 */
export const getTokenUsdRate = async (
  mintAddress: string,
): Promise<number | null> => {
  const response = await fetch(
    `https://api.dexscreener.com/latest/dex/tokens/${mintAddress}`,
  );
  if (!response.ok) {
    throw new Error(`DexScreener request failed: HTTP ${response.status}`);
  }

  const { pairs } = (await response.json()) as { pairs?: DexScreenerPair[] };
  if (!pairs?.length) return null;

  const byLiquidity = [...pairs].sort(
    (a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0),
  );

  const asBase = byLiquidity.find(
    (pair) =>
      pair.baseToken?.address === mintAddress && Number(pair.priceUsd) > 0,
  );
  if (asBase) return Number(asBase.priceUsd);

  const asQuote = byLiquidity.find(
    (pair) =>
      pair.quoteToken?.address === mintAddress &&
      Number(pair.priceUsd) > 0 &&
      Number(pair.priceNative) > 0,
  );
  if (asQuote) return Number(asQuote.priceUsd) / Number(asQuote.priceNative);

  return null;
};
