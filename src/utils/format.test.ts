import { describe, expect, it } from "vitest";
import { formatDate } from "./format";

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
