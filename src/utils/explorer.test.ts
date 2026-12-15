import { describe, expect, it } from "vitest";
import { getExplorerLink } from "./explorer";

describe("getExplorerLink", () => {
  it("builds a transaction link for the chosen explorer", () => {
    const link = getExplorerLink("solscan", "abc");

    expect(link).toBe("https://solscan.io/tx/abc?cluster=mainnet-beta");
  });
});
