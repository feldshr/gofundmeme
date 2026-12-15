import { describe, expect, it } from "vitest";

import { getRecordUnlockDetails, isClaimCooldownActive } from "./utils";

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
