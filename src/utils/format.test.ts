import { describe, expect, it } from "vitest";
import { formatCountdown, formatDate, walletAddressToShorten } from "./format";

describe("formatDate", () => {
  it("shows the day, short month, year and time", () => {
    const date = new Date("2026-01-08T14:05:00Z");
    const result = formatDate(date, "en-GB");

    expect(result).toBe("8 Jan 2026, 14:05");
  });

  it("pads hours and minutes with a zero", () => {
    const date = new Date("2026-01-08T03:07:00Z");
    const result = formatDate(date, "en-GB");

    expect(result).toBe("8 Jan 2026, 03:07");
  });

  it("shows midnight as 00:00", () => {
    const date = new Date("2026-01-08T00:00:00Z");
    const result = formatDate(date, "en-GB");

    expect(result).toBe("8 Jan 2026, 00:00");
  });

  it("follows the given locale", () => {
    const date = new Date("2026-01-08T00:00:00Z");

    expect(formatDate(date, "de-DE")).toBe("08.01.2026, 00:00");
  });
});

describe("formatCountdown", () => {
  const SECOND = 1_000;
  const MINUTE = 60 * SECOND;
  const HOUR = 60 * MINUTE;
  const DAY = 24 * HOUR;

  it.each([
    {
      description: "keeps zero seconds, so the text does not jump",
      ms: 1 * DAY + 3 * HOUR + 35 * MINUTE,
      expected: "1d 03h 35m 00s",
    },
    {
      description: "keeps zero units in the middle",
      ms: 2 * DAY + 5 * SECOND,
      expected: "2d 00h 00m 05s",
    },
    {
      description: "starts from minutes under an hour",
      ms: 59 * MINUTE + 5 * SECOND,
      expected: "59m 05s",
    },
    {
      description: "shows a whole hour with zeros",
      ms: HOUR,
      expected: "1h 00m 00s",
    },
    {
      description: "shows only seconds under a minute",
      ms: 9 * SECOND,
      expected: "9s",
    },
    {
      description: "rounds a part of a second up",
      ms: 59 * MINUTE + 59 * SECOND + 1,
      expected: "1h 00m 00s",
    },
    {
      description: "shows 1s in the last second",
      ms: 1,
      expected: "1s",
    },
    {
      description: "shows 0s when the time is up",
      ms: 0,
      expected: "0s",
    },
    {
      description: "shows 0s when the time has passed",
      ms: -5 * SECOND,
      expected: "0s",
    },
  ])("$description", ({ ms, expected }) => {
    expect(formatCountdown(ms)).toBe(expected);
  });
});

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
