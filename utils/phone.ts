// Iranian mobile number helpers (pure, shared by pages and tests).

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Converts Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII. */
export function toAsciiDigits(input: string): string {
  return (input || "").replace(/[۰-۹٠-٩]/g, (ch) => {
    const fa = FA_DIGITS.indexOf(ch);
    return String(fa >= 0 ? fa : AR_DIGITS.indexOf(ch));
  });
}

/**
 * Normalises an Iranian mobile number to `09xxxxxxxxx`.
 * Accepts Persian/Arabic digits, spaces/dashes, `+98`, `0098`, `98` and missing leading zero.
 * Returns null when the value is not a valid mobile number.
 */
export function normalizeIranMobile(input: string | null | undefined): string | null {
  let s = toAsciiDigits(String(input ?? "")).replace(/[\s\-().\u200c\u200f\u200e]/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  if (s.startsWith("0098")) s = s.slice(4);
  else if (s.startsWith("98") && s.length === 12) s = s.slice(2);
  if (/^9\d{9}$/.test(s)) s = "0" + s;
  return /^09\d{9}$/.test(s) ? s : null;
}

/** Vuetify-style rule: returns true or a Persian error message. */
export function mobileRule(v: string | null | undefined): true | string {
  if (!String(v ?? "").trim()) return "شماره موبایل الزامی است";
  return normalizeIranMobile(v) ? true : "شماره موبایل نامعتبر است (مثال: 09123456789)";
}

/** Same as mobileRule but an empty value is allowed (optional profile phone). */
export function optionalMobileRule(v: string | null | undefined): true | string {
  return String(v ?? "").trim() ? mobileRule(v) : true;
}
