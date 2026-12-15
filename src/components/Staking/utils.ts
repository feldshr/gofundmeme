import type { StakerRecord } from "./context/StakingContext";
import { getUnlockInfo } from "../../utils";

export const REWARD_SCALING_FACTOR = 1_000_000_000;

/**
 * Calculates claimable SOL rewards for a given staker record
 */
export const calculateRecordClaimableRewards = (
  record?: StakerRecord,
  cumulativeRewardsPerToken?: number,
): number => {
  if (!record || cumulativeRewardsPerToken === undefined) return 0;
  const diff = cumulativeRewardsPerToken - record.userCumulativeRewardsPerToken;
  if (diff <= 0) return 0;
  return (record.userStakedTokens * diff) / REWARD_SCALING_FACTOR;
};

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/**
 * The two largest units of a duration, rounded down, without a zero second
 * unit: "4d 21h", "1d", "7h 5m", "7h", "59m", "less than a minute".
 */
const formatTimeLeft = (ms: number): string => {
  const days = Math.floor(ms / DAY_MS);
  const hours = Math.floor((ms % DAY_MS) / HOUR_MS);
  const minutes = Math.floor((ms % HOUR_MS) / MINUTE_MS);

  const twoUnits = (big: string, small: number, smallUnit: string) =>
    small > 0 ? `${big} ${small}${smallUnit}` : big;

  if (days > 0) return twoUnits(`${days}d`, hours, "h");
  if (hours > 0) return twoUnits(`${hours}h`, minutes, "m");
  if (minutes > 0) return `${minutes}m`;
  return "less than a minute";
};

/**
 * Unlock state of a staking record plus the time left until it changes
 * (the end of the lock, or the end of the unstake window).
 */
export const getRecordUnlockDetails = (
  stakeDate: Date,
  nowMs: number = Date.now(),
) => {
  const unlock = getUnlockInfo(stakeDate, nowMs);
  const timeLeftMs = Math.max(0, unlock.date.getTime() - nowMs);

  return { ...unlock, remainingText: formatTimeLeft(timeLeftMs) };
};

/** Minimum delay between two claims of the same record, enforced on-chain. */
export const CLAIM_COOLDOWN_MS = 60_000;

export const isClaimCooldownActive = (
  lastClaimedTimestamp: Date | undefined,
  nowMs: number = Date.now(),
) =>
  !!lastClaimedTimestamp &&
  nowMs < lastClaimedTimestamp.getTime() + CLAIM_COOLDOWN_MS;
