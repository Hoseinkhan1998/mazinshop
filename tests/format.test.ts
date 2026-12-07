import { describe, it, expect } from "vitest";
import { formatNumber, formatToman, formatPersianDate } from "~/utils/format";

describe("format", () => {
  it("formats numbers with Persian digits and separators", () => {
    expect(formatNumber(1234567)).toBe("۱٬۲۳۴٬۵۶۷");
    expect(formatNumber(0)).toBe("۰");
  });

  it("returns an empty string for missing or invalid numbers", () => {
    expect(formatNumber(null)).toBe("");
    expect(formatNumber(undefined)).toBe("");
    expect(formatNumber(Number.NaN)).toBe("");
    expect(formatToman(null)).toBe("");
  });

  it("appends the toman unit", () => {
    expect(formatToman(42000)).toBe("۴۲٬۰۰۰ تومان");
  });

  it("formats dates in the Persian calendar, in Tehran time", () => {
    expect(formatPersianDate("2025-03-21T12:00:00Z")).toBe("۱ فروردین ۱۴۰۴");
    // 21:00 UTC is already the next day in Tehran
    expect(formatPersianDate("2025-03-20T21:00:00Z")).toBe("۱ فروردین ۱۴۰۴");
  });

  it("returns an empty string for missing or invalid dates", () => {
    expect(formatPersianDate(null)).toBe("");
    expect(formatPersianDate("not a date")).toBe("");
  });
});
