import { describe, expect, it } from "vitest";

import type { StakerRecord } from "./context/StakingContext";
import {
  calculateRecordClaimableRewards,
  getRecordUnlockDetails,
  getUnlockInfo,
  isClaimCooldownActive,
} from "./utils";

// A record with ordinary values; each test overrides only what it is about.
const createRecord = (overrides: Partial<StakerRecord> = {}): StakerRecord => ({
  record: 0,
  claimedRewards: 0,
  stakingTimestamp: new Date("2026-01-01T00:00:00Z"),
  lastClaimedTimestamp: new Date("2026-01-01T00:00:00Z"),
  userStakedTokens: 1_000,
  userCumulativeRewardsPerToken: 2_000_000,
  userAccumulatedRewards: 0,
  ...overrides,
});

describe("isClaimCooldownActive", () => {
  const claimedAt = new Date("2026-01-01T00:00:00Z");

  it("is not active when the record was never claimed", () => {
    const result = isClaimCooldownActive(undefined);

    expect(result).toBe(false);
  });

  it.each([
    {
      description: "is active right after a claim",
      nowMs: claimedAt.getTime(),
      expected: true,
    },
    {
      description: "is active 1 ms before the cooldown ends",
      nowMs: claimedAt.getTime() + 59_999,
      expected: true,
    },
    {
      description: "ends exactly 60 seconds after the claim",
      nowMs: claimedAt.getTime() + 60_000,
      expected: false,
    },
  ])("$description", ({ nowMs, expected }) => {
    const result = isClaimCooldownActive(claimedAt, nowMs);

    expect(result).toBe(expected);
  });
});

describe("getRecordUnlockDetails", () => {
  const MINUTE = 60_000;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;
  const stakeDate = new Date("2026-01-01T00:00:00Z");
  const unlockAt = stakeDate.getTime() + 7 * DAY;

  it.each([
    { left: 4 * DAY + 21 * HOUR, expected: "4d 21h" },
    { left: 20 * HOUR + 15 * MINUTE, expected: "20h 15m" },
    { left: 59_999, expected: "less than a minute" },
    { left: 1 * DAY, expected: "1d" },
    { left: 23 * HOUR + 59 * MINUTE, expected: "23h 59m" },
    { left: 1 * HOUR, expected: "1h" },
    { left: 59 * MINUTE, expected: "59m" },
    { left: MINUTE, expected: "1m" },
  ])("shows $expected when that much time is left", ({ left, expected }) => {
    const result = getRecordUnlockDetails(stakeDate, unlockAt - left);

    expect(result.remainingText).toBe(expected);
  });

  it("counts down to the end of the unstake window once unlocked", () => {
    const result = getRecordUnlockDetails(
      stakeDate,
      unlockAt + 1 * DAY + 1 * MINUTE,
    );

    expect(result.remainingText).toBe("5d 23h");
  });
});

describe("calculateRecordClaimableRewards", () => {
  it("returns 0 when there is no record", () => {
    const result = calculateRecordClaimableRewards(undefined, 1_000_000);

    expect(result).toBe(0);
  });

  it("returns 0 while the pool data is not loaded", () => {
    const record = createRecord();
    const result = calculateRecordClaimableRewards(record, undefined);

    expect(result).toBe(0);
  });

  it("multiplies the stake by the reward growth since the last claim", () => {
    const record = createRecord({
      userStakedTokens: 1_000,
      userCumulativeRewardsPerToken: 500_000,
    });
    const result = calculateRecordClaimableRewards(record, 1_000_000);

    expect(result).toBe(0.5);
  });

  it("returns 0 when nothing has accrued since the last claim", () => {
    const record = createRecord({
      userCumulativeRewardsPerToken: 1_000_000,
    });
    const result = calculateRecordClaimableRewards(record, 1_000_000);

    expect(result).toBe(0);
  });

  it("returns 0 when the pool counter is behind the record", () => {
    const record = createRecord({
      userCumulativeRewardsPerToken: 1_000_200,
    });
    const result = calculateRecordClaimableRewards(record, 1_000_000);

    expect(result).toBe(0);
  });

  it("ignores userAccumulatedRewards", () => {
    const record = createRecord({
      userStakedTokens: 1_000,
      userCumulativeRewardsPerToken: 500_000,
      userAccumulatedRewards: 1_000_000,
    });
    const result = calculateRecordClaimableRewards(record, 1_000_000);

    expect(result).toBe(0.5);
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
