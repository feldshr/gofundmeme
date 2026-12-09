/**
 * All query keys in one place.
 *
 * On-chain data lives under `["chain", endpoint, ...]`:
 * - switching RPC changes the key, so data is refetched from the new node;
 * - after a transaction, invalidating `chainKeys.all` refreshes every balance
 *   and staking value at once.
 */
export const priceKeys = {
  gfmUsd: ["price", "gfm-usd"] as const,
  solUsd: ["price", "sol-usd"] as const,
};

export const chainKeys = {
  all: ["chain"] as const,
  staking: (endpoint: string) => ["chain", endpoint, "staking"] as const,
  stakingAccount: (endpoint: string, owner?: string) =>
    ["chain", endpoint, "staking-account", owner] as const,
  tokenBalance: (endpoint: string, owner: string | undefined, mint: string) =>
    ["chain", endpoint, "token-balance", owner, mint] as const,
  solBalance: (endpoint: string, owner?: string) =>
    ["chain", endpoint, "sol-balance", owner] as const,
};
