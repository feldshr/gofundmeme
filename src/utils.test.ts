import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getUnlockInfo, walletAddressToShorten } from "./utils";

describe("walletAddressToShorten", () => {
  it("keeps the first 4 and last 4 characters of a long address", () => {
    const address = "E1jCTXdkMRoawoWoqfbhiNkkLbxcSHPssMo36U84pump";

    const result = walletAddressToShorten(address);

    expect(result).toBe("E1jC..pump");
  });

  it("returns an empty string when there is no address", () => {
    expect(walletAddressToShorten(undefined)).toBe("");
  });

  it("returns the same address when it is short enough", () => {
    const address = "E1jCTXdk";

    const result = walletAddressToShorten(address);

    expect(result).toBe(address);
  });
});

describe("getUnlockInfo", () => {
  // Staking cycle: 7 days locked, then 7 days unlocked, then it repeats.
  const stakeDate = new Date("2026-01-01T00:00:00Z");

  beforeEach(() => {
    // Replace the real clock with a fake one we control.
    vi.useFakeTimers();
  });

  afterEach(() => {
    // Give the real clock back, so other tests are not affected.
    vi.useRealTimers();
  });

  it("is locked during the first 7 days", () => {
    vi.setSystemTime(new Date("2026-01-02T00:00:00Z")); // 1 day after staking

    const result = getUnlockInfo(stakeDate);

    expect(result).toEqual({
      unlockAvailable: false,
      date: new Date("2026-01-08T00:00:00Z"), // lock ends after 7 days
    });
  });

  it("is unlocked during days 7-14", () => {
    vi.setSystemTime(new Date("2026-01-11T00:00:00Z")); // 10 days after staking

    const result = getUnlockInfo(stakeDate);

    expect(result).toEqual({
      unlockAvailable: true,
      date: new Date("2026-01-15T00:00:00Z"), // unstake window closes at 14 days
    });
  });

  it("is locked again during days 14-21", () => {
    vi.setSystemTime(new Date("2026-01-20T00:00:00Z")); // 19 days after staking

    const result = getUnlockInfo(stakeDate);

    expect(result).toEqual({
      unlockAvailable: false,
      date: new Date("2026-01-22T00:00:00Z"), // lock ends after 21 days
    });
  });

  it("is unlocked exactly at the 7-day mark", () => {
    vi.setSystemTime(new Date("2026-01-08T00:00:00Z")); // exactly 7 days after staking

    const result = getUnlockInfo(stakeDate);

    expect(result).toEqual({
      unlockAvailable: true,
      date: new Date("2026-01-15T00:00:00Z"), // unstake window closes at 14 days
    });
  });
});
