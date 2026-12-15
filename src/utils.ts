import {
  NETWORK,
  SOL_EXPLORERS,
  STAKING_DURATION,
  type ExplorerKey,
} from "./constants";
import type { UnlockInfo } from "./types/staking";

export const getExplorerLink = (explorerKey: ExplorerKey, value: string) => {
  const explorer = SOL_EXPLORERS[explorerKey];
  return `${explorer.href}tx/${value}?cluster=${NETWORK}`;
};

export const walletAddressToShorten = (walletAddress?: string) => {
  if (!walletAddress) return "";
  if (walletAddress.length <= 8) return walletAddress;
  return `${walletAddress.slice(0, 4)}..${walletAddress.slice(-4)}`;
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
