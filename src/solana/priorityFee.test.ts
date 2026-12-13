import { describe, expect, it, vi } from "vitest";
import {
  getComputeUnitLimit,
  getComputeUnitPrice,
  getRecentComputeUnitPrices,
  MAX_COMPUTE_UNIT_LIMIT,
} from "./priorityFee";
import { PublicKey } from "@solana/web3.js";

describe("getComputeUnitPrice", () => {
  const limits = { min: 1_000, max: 100_000 };

  it.each([
    [30_000, [30_000, 10_000, 20_000, 35_000, 40_000]],
    [16_186, [1_001, 40_000, 2_013, 30_360]],
  ])("returns median %i for %j", (expected, recentPrices) => {
    const result = getComputeUnitPrice(recentPrices, limits);
    expect(result).toBe(expected);
  });

  it("returns max when the median is above max", () => {
    const recentPrices = [200_000, 300_000, 400_000];
    const result = getComputeUnitPrice(recentPrices, limits);
    expect(result).toBe(limits.max);
  });

  it("returns min when there are no recent prices", () => {
    const recentPrices: number[] = [];
    const result = getComputeUnitPrice(recentPrices, limits);
    expect(result).toBe(limits.min);
  });

  it("returns min when the median is below min", () => {
    const recentPrices = [132, 112, 443];
    const result = getComputeUnitPrice(recentPrices, limits);
    expect(result).toBe(limits.min);
  });

  it("returns min when the median is equal to min", () => {
    const recentPrices = [1_000, 1_000, 1_000];
    const result = getComputeUnitPrice(recentPrices, limits);
    expect(result).toBe(limits.min);
  });

  it("returns max when the median is equal to max", () => {
    const recentPrices = [100_000, 100_000, 100_000];
    const result = getComputeUnitPrice(recentPrices, limits);
    expect(result).toBe(limits.max);
  });
});

describe("getComputeUnitLimit", () => {
  const options = { margin: 0.2, fallback: 200_000 };

  it("returns fallback when unitsConsumed is undefined", () => {
    const result = getComputeUnitLimit(undefined, options);
    expect(result).toBe(options.fallback);
  });

  it("returns fallback when unitsConsumed is 0", () => {
    const result = getComputeUnitLimit(0, options);
    expect(result).toBe(options.fallback);
  });

  it("returns unitsConsumed with margin applied", () => {
    const result = getComputeUnitLimit(500_000, options);
    expect(result).toBe(600_000); // 500_000 * 1.2 = 600_000
  });

  it("does not exceed MAX_COMPUTE_UNIT_LIMIT", () => {
    const result = getComputeUnitLimit(1_400_000, options);
    expect(result).toBe(MAX_COMPUTE_UNIT_LIMIT);
  });

  it("returns 55000 for 50000 units with a 10% margin", () => {
    const result = getComputeUnitLimit(50_000, {
      margin: 0.1,
      fallback: 200_000,
    });
    expect(result).toBe(55_000);
  });

  it("rounds the limit up", () => {
    expect(getComputeUnitLimit(45_001, options)).toBe(54_002); // 54 001.2 → 54_002
  });
});

describe("getRecentComputeUnitPrices", () => {
  it("returns an array of recent compute unit prices", async () => {
    const connection = {
      getRecentPrioritizationFees: vi.fn().mockResolvedValue([
        { slot: 1, prioritizationFee: 5_000 },
        { slot: 2, prioritizationFee: 0 },
      ]),
    };
    const result = await getRecentComputeUnitPrices(connection, [
      PublicKey.default,
    ]);
    expect(result).toEqual([5_000, 0]);
  });

  it("passes the accounts to the RPC", async () => {
    const accounts = [PublicKey.default];
    const connection = {
      getRecentPrioritizationFees: vi.fn().mockResolvedValue([]),
    };

    await getRecentComputeUnitPrices(connection, accounts);

    expect(connection.getRecentPrioritizationFees).toHaveBeenCalledWith({
      lockedWritableAccounts: accounts,
    });
  });

  it("returns an empty array when the RPC returns no prices", async () => {
    const connection = {
      getRecentPrioritizationFees: vi.fn().mockResolvedValue([]),
    };
    const result = await getRecentComputeUnitPrices(connection, [
      PublicKey.default,
    ]);
    expect(result).toEqual([]);
  });

  it("does not catch RPC errors", async () => {
    const connection = {
      getRecentPrioritizationFees: vi
        .fn()
        .mockRejectedValue(new Error("429 Too Many Requests")),
    };
    await expect(
      getRecentComputeUnitPrices(connection, [PublicKey.default]),
    ).rejects.toThrow("429 Too Many Requests");
  });
});
