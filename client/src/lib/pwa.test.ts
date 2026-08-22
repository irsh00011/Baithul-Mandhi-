import { describe, expect, it } from "vitest";
import { PWA_MANIFEST_PATH, PWA_SERVICE_WORKER_PATH } from "./pwa";

describe("PWA app shell", () => {
  it("uses stable root paths for the generated manifest and service worker", () => {
    expect(PWA_MANIFEST_PATH).toBe("/manifest.webmanifest");
    expect(PWA_SERVICE_WORKER_PATH).toBe("/sw.js");
  });
});
