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
