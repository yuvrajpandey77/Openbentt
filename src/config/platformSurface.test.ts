import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/isDesktopApp", () => ({
  isDesktopApp: () => false,
}));

import { webRedirectForDesktopOnlyPath } from "./platformSurface";

describe("webRedirectForDesktopOnlyPath", () => {
  it("sends web /setup to download", () => {
    expect(webRedirectForDesktopOnlyPath("/setup")).toBe("/download");
    expect(webRedirectForDesktopOnlyPath("/setup/")).toBe("/download");
  });

  it("sends web /welcome to home", () => {
    expect(webRedirectForDesktopOnlyPath("/welcome")).toBe("/");
  });

  it("leaves normal paths alone", () => {
    expect(webRedirectForDesktopOnlyPath("/account")).toBeNull();
    expect(webRedirectForDesktopOnlyPath("/download")).toBeNull();
  });
});
