import { describe, it, expect } from "vitest";
import {
  normalizeDigits,
  normalizePostalCode,
  isValidIranPostalCode,
  postalCodeRule,
  isAddressSelfRecipient,
  formatAddressLine,
  canSubmitAddressForm,
  sanitizeRedirectPath,
} from "~/utils/address";

describe("normalizeDigits & normalizePostalCode", () => {
  it("converts Persian and Arabic-Indic digits to ASCII", () => {
    expect(normalizeDigits("۰۱۲۳۴۵۶۷۸۹")).toBe("0123456789");
    expect(normalizeDigits("٠١٢٣٤٥٦٧٨٩")).toBe("0123456789");
  });

  it("strips non-digits and caps postal code at 10 digits", () => {
    expect(normalizePostalCode("۱۷۴۵۶-۹۳۹۹۳")).toBe("1745693993");
    expect(normalizePostalCode("0012345678999")).toBe("0012345678");
    expect(normalizePostalCode("  abc  ")).toBe("");
  });
});

describe("isValidIranPostalCode & postalCodeRule", () => {
  it("accepts 10-digit ASCII, Persian, and leading-zero postal codes", () => {
    expect(isValidIranPostalCode("1745693993")).toBe(true);
    expect(isValidIranPostalCode("۱۷۴۵۶۹۳۹۹۳")).toBe(true);
    expect(isValidIranPostalCode("0123456789")).toBe(true);
    expect(isValidIranPostalCode("17456-93993")).toBe(true);
  });

  it("rejects short, long, or alphabetic postal codes", () => {
    expect(isValidIranPostalCode("123456789")).toBe(false);
    expect(isValidIranPostalCode("12345678901")).toBe(false);
    expect(isValidIranPostalCode("12345abcde")).toBe(false);
    expect(isValidIranPostalCode("")).toBe(false);
  });

  it("returns Persian validation messages from postalCodeRule", () => {
    expect(postalCodeRule("")).toBe("کد پستی الزامی است");
    expect(postalCodeRule("12345")).toBe("کد پستی باید ۱۰ رقم باشد");
    expect(postalCodeRule("۱۷۴۵۶۹۳۹۹۳")).toBe(true);
  });
});

describe("isAddressSelfRecipient", () => {
  it("matches normalized phones and trimmed names", () => {
    expect(
      isAddressSelfRecipient(
        { recipient_name: " حسین مزینانی ", phone: "+98 935 820 3460" },
        { full_name: "حسین مزینانی", phone_number: "09358203460" },
      ),
    ).toBe(true);

    expect(
      isAddressSelfRecipient(
        { recipient_name: "سارا رضایی", phone: "09121112233" },
        { full_name: "حسین مزینانی", phone_number: "09358203460" },
      ),
    ).toBe(false);

    expect(
      isAddressSelfRecipient(
        { recipient_name: "حسین مزینانی", phone: "09358203460" },
        { full_name: "حسین مزینانی", phone_number: null },
      ),
    ).toBe(false);
  });
});

describe("formatAddressLine", () => {
  it("formats full address with and without unit", () => {
    expect(
      formatAddressLine({
        province: "تهران",
        city: "تهران",
        street_address: "خیابان ولیعصر",
        plaque: "۱۲",
        unit: "۴",
      }),
    ).toBe("تهران، تهران، خیابان ولیعصر، پلاک ۱۲، واحد ۴");

    expect(
      formatAddressLine({
        province: "اصفهان",
        city: "کاشان",
        street_address: "بلوار امیرکبیر",
        plaque: "8",
        unit: "",
      }),
    ).toBe("اصفهان، کاشان، بلوار امیرکبیر، پلاک 8");
  });
});

describe("canSubmitAddressForm", () => {
  const baseForm = {
    title: "منزل",
    province: "تهران",
    city: "تهران",
    street_address: "ولیعصر",
    plaque: "12",
    postal_code: "۱۷۴۵۶۹۳۹۹۳",
    recipient_name: "",
    phone: "",
    notSelfRecipient: false,
  };

  it("allows self-recipient submission when profile name is empty and recipient_name is typed", () => {
    expect(canSubmitAddressForm(baseForm, "", "09358203460")).toBe(false);
    expect(canSubmitAddressForm({ ...baseForm, recipient_name: "حسین مزینانی" }, "", "09358203460")).toBe(true);
  });

  it("allows self-recipient submission when profile name and phone are already present", () => {
    expect(canSubmitAddressForm(baseForm, "حسین مزینانی", "09358203460")).toBe(true);
  });

  it("requires both name and valid mobile when notSelfRecipient is true", () => {
    expect(canSubmitAddressForm({ ...baseForm, notSelfRecipient: true, recipient_name: "سارا" }, "حسین", "09358203460")).toBe(false);
    expect(
      canSubmitAddressForm({ ...baseForm, notSelfRecipient: true, recipient_name: "سارا", phone: "09123456789" }, "حسین", "09358203460"),
    ).toBe(true);
  });
});

describe("sanitizeRedirectPath", () => {
  it("allows safe internal paths and rejects open redirects", () => {
    expect(sanitizeRedirectPath("/userInfo")).toBe("/userInfo");
    expect(sanitizeRedirectPath("/products/74#comments")).toBe("/products/74#comments");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.com")).toBe("/");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/");
    expect(sanitizeRedirectPath("")).toBe("/");
  });
});
