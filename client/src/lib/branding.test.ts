import { describe, expect, it } from "vitest";
import { BRAND } from "./branding";

describe("Bait Al Mandi branding", () => {
  it("uses the requested name, placeholder, and red theme", () => {
    expect(BRAND.name).toBe("Bait Al Mandi");
    expect(BRAND.appName).toBe("Bait Al Mandi Waiting List");
    expect(BRAND.location).toBe("Thiruvanmiyur, Chennai");
    expect(BRAND.themeColor).toBe("#b51f2a");
    expect(BRAND.storagePrefix).toBe("bait-al-mandi");
  });

  it("references durable web-storage assets", () => {
    expect(BRAND.logo).toBe("/brand/logo-enhanced.png");
    expect(BRAND.texture).toBe("/brand/reception-texture.webp");
    expect(BRAND.emptyArt).toBe("/brand/waiting-illustration.webp");
  });
});
