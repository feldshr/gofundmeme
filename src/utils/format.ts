// Numbers always use en-US: 1,234.57.
const LOCALE = "en-US";

/** Plain number, e.g. 1,234.57. Returns undefined for a missing value. */
export const formatNumber = (value: number | undefined, maxDigits = 2) =>
  value?.toLocaleString(LOCALE, { maximumFractionDigits: maxDigits });

/** Short compact number, e.g. 1.2M. Returns undefined for a missing value. */
export const formatCompact = (value: number | undefined) =>
  value?.toLocaleString(LOCALE, {
    maximumFractionDigits: 2,
    notation: "compact",
    compactDisplay: "short",
  });

/**
 * Date and time in the user's language and time zone, written the way that
 * language usually writes them: 8 Jan 2026, 14:05 (en-GB),
 * Jan 8, 2026, 2:05 PM (en-US), 08.01.2026, 14:05 (de-DE).
 * Numbers above stay en-US on purpose: a decimal comma would not match the
 * amount inputs. Pass `locale` only where the result has to be fixed, as in
 * tests.
 */
export const formatDate = (date: Date, locale?: string): string =>
  date.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });

const SECOND_MS = 1_000;
const MINUTE_MS = 60 * SECOND_MS;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

/** Whole days, hours, minutes and seconds of a duration, rounded down. */
const splitDuration = (ms: number) => ({
  days: Math.floor(ms / DAY_MS),
  hours: Math.floor((ms % DAY_MS) / HOUR_MS),
  minutes: Math.floor((ms % HOUR_MS) / MINUTE_MS),
  seconds: Math.floor((ms % MINUTE_MS) / SECOND_MS),
});

/**
 * A rough duration for text that does not tick: the two largest units,
 * rounded down, without a zero second unit: "4d 21h", "1d", "7h 5m", "59m",
 * "less than a minute".
 */
export const formatTimeLeft = (ms: number): string => {
  const { days, hours, minutes } = splitDuration(ms);

  const twoUnits = (big: string, small: number, smallUnit: string) =>
    small > 0 ? `${big} ${small}${smallUnit}` : big;

  if (days > 0) return twoUnits(`${days}d`, hours, "h");
  if (hours > 0) return twoUnits(`${hours}h`, minutes, "m");
  if (minutes > 0) return `${minutes}m`;
  return "less than a minute";
};

/**
 * A live countdown: every unit from the largest non-zero one down to seconds,
 * so the text keeps its shape while it ticks: "1d 03h 35m 00s", "59m 05s",
 * "9s". Units after the first have two digits. Seconds are rounded up, so
 * the countdown shows "1s", not "0s", in its last second.
 */
export const formatCountdown = (ms: number): string => {
  const wholeSecondsMs = Math.ceil(Math.max(0, ms) / SECOND_MS) * SECOND_MS;
  const { days, hours, minutes, seconds } = splitDuration(wholeSecondsMs);

  const units: [number, string][] = [
    [days, "d"],
    [hours, "h"],
    [minutes, "m"],
    [seconds, "s"],
  ];
  const first = units.findIndex(([value]) => value > 0);
  // Nothing left: show "0s" instead of an empty string.
  const shown = first === -1 ? units.slice(-1) : units.slice(first);

  return shown
    .map(([value, unit], i) =>
      i === 0 ? `${value}${unit}` : `${String(value).padStart(2, "0")}${unit}`,
    )
    .join(" ");
};

/** A long wallet address or signature as its first and last 4 characters: "E1jC..pump". */
export const walletAddressToShorten = (walletAddress?: string) => {
  if (!walletAddress) return "";
  if (walletAddress.length <= 8) return walletAddress;
  return `${walletAddress.slice(0, 4)}..${walletAddress.slice(-4)}`;
};
