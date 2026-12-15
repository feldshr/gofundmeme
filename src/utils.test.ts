import { describe, expect, it } from "vitest";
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
  const DAY = 24 * 60 * 60 * 1_000;
  const stakeDate = new Date("2026-01-01T00:00:00Z");

  it.each([
    {
      description: "when the clock is behind the stake time",
      elapsed: -2_000,
      unlockAvailable: false,
      date: "2026-01-08T00:00:00Z",
    },
    {
      description: "right after staking",
      elapsed: 0,
      unlockAvailable: false,
      date: "2026-01-08T00:00:00Z",
    },
    {
      description: "1 ms before the lock ends",
      elapsed: 7 * DAY - 1,
      unlockAvailable: false,
      date: "2026-01-08T00:00:00Z",
    },
    {
      description: "when the lock ends",
      elapsed: 7 * DAY,
      unlockAvailable: true,
      date: "2026-01-15T00:00:00Z",
    },
    {
      description: "1 ms before the unstake window closes",
      elapsed: 14 * DAY - 1,
      unlockAvailable: true,
      date: "2026-01-15T00:00:00Z",
    },
    {
      description: "when the unstake window closes",
      elapsed: 14 * DAY,
      unlockAvailable: false,
      date: "2026-01-22T00:00:00Z",
    },
    {
      description: "in the second cycle's unstake window",
      elapsed: 21 * DAY,
      unlockAvailable: true,
      date: "2026-01-29T00:00:00Z",
    },
  ])("$description", ({ elapsed, unlockAvailable, date }) => {
    const result = getUnlockInfo(stakeDate, stakeDate.getTime() + elapsed);

    expect(result).toEqual({ unlockAvailable, date: new Date(date) });
  });
});
