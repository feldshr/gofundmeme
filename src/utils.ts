import {
  NETWORK,
  SOL_EXPLORERS,
  STAKING_DURATION,
  type ExplorerKey,
} from "./constants";
import type { TimeRemaining } from "./types/basic";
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

export const calculateTimeRemaining = (
  targetDate: Date,
): TimeRemaining | undefined => {
  const currentTime = new Date().getTime();
  const difference = targetDate.getTime() - currentTime;

  if (difference <= 0) {
    return undefined;
  }

  const months = Math.floor(difference / (1000 * 60 * 60 * 24 * 30));
  const days = Math.floor(
    (difference % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24),
  );
  const hours = Math.floor(
    (difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
  );
  const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((difference % (1000 * 60)) / 1000);
  return { months, days, hours, minutes, seconds };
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
