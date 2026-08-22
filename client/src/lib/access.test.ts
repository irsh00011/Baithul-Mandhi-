import { describe, expect, it } from "vitest";
import { matchesAccessPin, normalizePin } from "./access";

describe("pre-entry PIN access", () => {
  it("keeps only numeric PIN input and limits it to eight digits", () => {
    expect(normalizePin("12ab34-567890")).toBe("12345678");
  });

  it("unlocks only when the supplied PIN matches the configured PIN", () => {
    expect(matchesAccessPin("1234", "1234")).toBe(true);
    expect(matchesAccessPin("1235", "1234")).toBe(false);
    expect(matchesAccessPin("", "1234")).toBe(false);
  });
});
