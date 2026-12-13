import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRecentComputeUnitPricesOptions } from "./queryOptions";
import { QueryClient } from "@tanstack/react-query";
import { PublicKey } from "@solana/web3.js";

describe("getRecentComputeUnitPricesOptions", () => {
  const createConnection = (rpcEndpoint = "https://rpc.test") => ({
    rpcEndpoint,
    getRecentPrioritizationFees: vi
      .fn()
      .mockResolvedValue([{ slot: 1, prioritizationFee: 5_000 }]),
  });
  beforeEach(() => {
    // Replace the real clock with a fake one we control.
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    // Give the real clock back, so other tests are not affected.
    vi.useRealTimers();
  });

  it("returns the recent prices", async () => {
    const connection = createConnection();
    const options = getRecentComputeUnitPricesOptions(connection, [
      PublicKey.default,
    ]);
    const queryClient = new QueryClient();

    const result = await queryClient.query(options);

    expect(result).toEqual([5_000]);
  });

  it("uses the cache for 30 seconds", async () => {
    const connection = createConnection();
    const options = getRecentComputeUnitPricesOptions(connection, [
      PublicKey.default,
    ]);
    const queryClient = new QueryClient();
    await queryClient.query(options);
    vi.advanceTimersByTime(29_999);
    await queryClient.query(options);
    expect(connection.getRecentPrioritizationFees).toHaveBeenCalledTimes(1);
  });

  it("asks the RPC again after 30 seconds", async () => {
    const connection = createConnection();
    const options = getRecentComputeUnitPricesOptions(connection, [
      PublicKey.default,
    ]);
    const queryClient = new QueryClient();
    await queryClient.query(options);
    vi.advanceTimersByTime(30_001);
    await queryClient.query(options);
    expect(connection.getRecentPrioritizationFees).toHaveBeenCalledTimes(2);
  });

  it("keeps prices of different RPCs apart", async () => {
    const connectionA = createConnection("https://rpc-a.test");
    const connectionB = createConnection("https://rpc-b.test");
    const optionsA = getRecentComputeUnitPricesOptions(connectionA, [
      PublicKey.default,
    ]);
    const optionsB = getRecentComputeUnitPricesOptions(connectionB, [
      PublicKey.default,
    ]);
    const queryClient = new QueryClient();
    await queryClient.query(optionsA);
    await queryClient.query(optionsB);
    expect(connectionA.getRecentPrioritizationFees).toHaveBeenCalledTimes(1);
    expect(connectionB.getRecentPrioritizationFees).toHaveBeenCalledTimes(1);
  });
});
