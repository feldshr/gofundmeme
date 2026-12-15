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
