import type { Connection, PublicKey } from "@solana/web3.js";
import Decimal from "decimal.js";

/**
 * Picks the compute unit price (micro-lamports per compute unit) for our
 * transaction from recent network prices.
 *
 * - Takes the median of `recentPrices` (for an even count: the average of the
 *   two middle values, rounded down).
 * - Clamps it to `[min, max]`.
 * - Returns `min` when there are no recent prices.
 */
export const getComputeUnitPrice = (
  recentPrices: number[],
  { min, max }: { min: number; max: number },
): number => {
  if (recentPrices.length === 0) return min;

  // Copy before sorting: `sort` changes the array in place, and the caller's
  // array must stay as it was.
  const sorted = [...recentPrices].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);

  const median =
    sorted.length % 2 === 1
      ? sorted[middle]
      : Math.floor((sorted[middle - 1] + sorted[middle]) / 2);

  return Math.min(Math.max(median, min), max);
};

/** Solana's hard limit of compute units for a single transaction. */
export const MAX_COMPUTE_UNIT_LIMIT = 1_400_000;

/**
 * Bounds for the compute unit price, in micro-lamports per compute unit.
 * At 200_000 units, `max` costs 0.0002 SOL: the most a user ever pays.
 */
export const COMPUTE_UNIT_PRICE_LIMITS = { min: 1_000, max: 1_000_000 };

/** +20% on top of the simulation; 300_000 units when it gives nothing. */
export const COMPUTE_UNIT_LIMIT_OPTIONS = { margin: 0.2, fallback: 300_000 };

/**
 * Picks the compute unit limit for our transaction from a simulation.
 *
 * - Adds `margin` on top of the units the simulation consumed
 *   (0.2 = +20%), rounded up.
 * - Never exceeds MAX_COMPUTE_UNIT_LIMIT.
 * - Returns `fallback` when the simulation gave no usable number
 *   (`undefined` or 0).
 */
export const getComputeUnitLimit = (
  unitsConsumed: number | undefined,
  { margin, fallback }: { margin: number; fallback: number },
): number => {
  if (!unitsConsumed) return fallback;

  // Decimal, not plain numbers: 50_000 * 1.1 is 55000.00000000001 in
  // floating point, which rounding up would turn into 55_001.
  const limit = new Decimal(unitsConsumed)
    .mul(new Decimal(1).plus(margin))
    .ceil()
    .toNumber();
  return Math.min(limit, MAX_COMPUTE_UNIT_LIMIT);
};

/**
 * Asks the RPC node for the compute unit prices paid in recent slots
 * (about the last 150) by transactions that wrote to `accounts`.
 *
 * - Returns one price per slot, in micro-lamports per compute unit.
 * - Passes `accounts` to the node, so the prices reflect competition for
 *   the accounts our transaction touches, not the whole network.
 * - Does not catch RPC errors: the caller decides what to do without prices.
 */
export const getRecentComputeUnitPrices = async (
  connection: Pick<Connection, "getRecentPrioritizationFees">,
  accounts: PublicKey[],
): Promise<number[]> => {
  const fees = await connection.getRecentPrioritizationFees({
    lockedWritableAccounts: accounts,
  });
  return fees.map((fee) => fee.prioritizationFee);
};
