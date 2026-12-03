import { describe, it, expect } from "vitest";
import { isDevLoginAllowed, parseDevRole } from "../server/utils/devLogin";

describe("isDevLoginAllowed", () => {
  it("is false in production even when the flag is on", () => {
    expect(isDevLoginAllowed({ NODE_ENV: "production" }, { devLoginEnabled: true })).toBe(false);
  });
  it("is false when the flag is off or missing", () => {
    expect(isDevLoginAllowed({ NODE_ENV: "development" }, { devLoginEnabled: false })).toBe(false);
    expect(isDevLoginAllowed({ NODE_ENV: "development" }, {})).toBe(false);
  });
  it("is true only outside production with the flag on", () => {
    expect(isDevLoginAllowed({ NODE_ENV: "development" }, { devLoginEnabled: true })).toBe(true);
    expect(isDevLoginAllowed({}, { devLoginEnabled: true })).toBe(true);
  });
  it("parseDevRole only accepts admin/user", () => {
    expect(parseDevRole("admin")).toBe("admin");
    expect(parseDevRole("user")).toBe("user");
    expect(parseDevRole("root")).toBeNull();
    expect(parseDevRole(undefined)).toBeNull();
  });
});
