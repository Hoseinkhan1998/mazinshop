// Persian formatting helpers. Pure functions, no Nuxt imports so they are unit-testable.

// fixed time zone so the server render and the browser print the same day
const PERSIAN_DATE = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric", timeZone: "Asia/Tehran" });

/** Persian digits with thousands separators; "" for missing or invalid values. */
export const formatNumber = (value: number | null | undefined): string =>
  value === null || value === undefined || !Number.isFinite(value) ? "" : value.toLocaleString("fa-IR");

/** formatNumber plus the currency unit. */
export const formatToman = (value: number | null | undefined): string => {
  const n = formatNumber(value);
  return n ? `${n} تومان` : "";
};

/** Persian (Jalali) calendar date such as "۱ فروردین ۱۴۰۴"; "" for missing or invalid values. */
export const formatPersianDate = (value: Date | string | number | null | undefined): string => {
  if (value === null || value === undefined || value === "") return "";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "" : PERSIAN_DATE.format(date);
};
