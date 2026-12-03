import { describe, it, expect } from "vitest";
import { normalizeIranMobile, toAsciiDigits, mobileRule, optionalMobileRule } from "../utils/phone";

describe("phone helpers", () => {
  it("converts Persian and Arabic digits", () => {
    expect(toAsciiDigits("۰۹۱۲٣٤٥")).toBe("0912345");
  });
  it("normalises the accepted formats", () => {
    for (const v of ["09123456789", "9123456789", "989123456789", "+989123456789", "00989123456789", "۰۹۱۲۳۴۵۶۷۸۹", "٠٩١٢٣٤٥٦٧٨٩", "0912 345 6789", "0912-345-6789"]) {
      expect(normalizeIranMobile(v)).toBe("09123456789");
    }
  });
  it("rejects invalid numbers", () => {
    for (const v of ["", "0912345678", "091234567890", "08123456789", "abc", "02112345678", null, undefined]) {
      expect(normalizeIranMobile(v as any)).toBeNull();
    }
  });
  it("rules return Persian messages", () => {
    expect(mobileRule("")).toBe("شماره موبایل الزامی است");
    expect(mobileRule("123")).toContain("نامعتبر");
    expect(mobileRule("۰۹۱۲۳۴۵۶۷۸۹")).toBe(true);
    expect(optionalMobileRule("")).toBe(true);
    expect(optionalMobileRule("12")).toContain("نامعتبر");
  });
});
