import { describe, expect, it } from "vitest";
import {
  DEFAULT_EXPLORER,
  isExplorerKey,
  parseStoredSetting,
} from "./useSettings";

describe("parseStoredSetting", () => {
  // `raw` is the string as localStorage keeps it: JSON, so a stored
  // explorer key has quotes inside the quotes.
  it.each([
    {
      // Not the default explorer: otherwise the test would also pass if the
      // function always returned the default.
      description: "returns a known explorer",
      raw: '"solscan"',
      expected: "solscan",
    },
    {
      description: "falls back to the default when the setting is missing",
      raw: undefined,
      expected: DEFAULT_EXPLORER,
    },
    {
      description:
        "falls back to the default for an explorer that no longer exists",
      raw: '"solana_beach"',
      expected: DEFAULT_EXPLORER,
    },
    {
      description: "falls back to the default when the value is not JSON",
      raw: "not json",
      expected: DEFAULT_EXPLORER,
    },
    {
      description: "falls back to the default when the value is not a string",
      raw: "42",
      expected: DEFAULT_EXPLORER,
    },
    {
      // Object.hasOwn turns ["solscan"] into the key "solscan", so only the
      // string check rejects it.
      description: "falls back to the default for a list with an explorer",
      raw: '["solscan"]',
      expected: DEFAULT_EXPLORER,
    },
    {
      // Every object has inherited keys like `toString`: `"toString" in
      // SOL_EXPLORERS` is true, so the check must look at own keys only.
      description: "falls back to the default for an inherited object key",
      raw: '"toString"',
      expected: DEFAULT_EXPLORER,
    },
  ])("$description", ({ raw, expected }) => {
    const result = parseStoredSetting(raw, DEFAULT_EXPLORER, isExplorerKey);

    expect(result).toBe(expected);
  });
});
