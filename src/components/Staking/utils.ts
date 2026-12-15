import type { StakerRecord } from "./context/StakingContext";
import { STAKING_DURATION } from "../../constants";
import type { UnlockInfo } from "../../types/staking";
import { formatTimeLeft } from "../../utils/format";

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

/**
 * Whether a stake can be withdrawn now, and when that changes.
 *
 * A stake repeats the same cycle forever: `STAKING_DURATION.lock` locked,
 * then unlocked until the cycle (`STAKING_DURATION.full`) ends.
 */
export function getUnlockInfo(
  stakeDate: Date,
  nowMs: number = Date.now(),
): UnlockInfo {
  const { lock, full } = STAKING_DURATION;
  const stakeMs = stakeDate.getTime();

  const completedCycles = Math.max(0, Math.floor((nowMs - stakeMs) / full));
  const cycleStartMs = stakeMs + completedCycles * full;
  const unlockAvailable = nowMs - cycleStartMs >= lock;

  return {
    unlockAvailable,
    // Locked: the lock ends. Unlocked: the cycle ends and the lock starts over.
    date: new Date(cycleStartMs + (unlockAvailable ? full : lock)),
  };
}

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
