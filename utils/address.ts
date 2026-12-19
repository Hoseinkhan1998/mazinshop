// Pure address validation and formatting helpers shared by checkout and profile pages.
// Reuses `toAsciiDigits` and `normalizeIranMobile` from `utils/phone.ts`.

import { normalizeIranMobile, toAsciiDigits } from "./phone";

export interface AddressRecord {
  id: number;
  created_at?: string;
  user_id?: string;
  title: string;
  recipient_name: string;
  province: string;
  city: string;
  street_address: string;
  plaque: string;
  unit?: string | null;
  postal_code: string;
  phone: string;
  email?: string | null;
  is_default: boolean;
}

export interface AddressFormValues {
  title: string;
  province: string;
  city: string;
  street_address: string;
  plaque: string;
  unit: string;
  postal_code: string;
  email: string;
  recipient_name: string;
  phone: string;
  notSelfRecipient: boolean;
}

export interface AddressSubmitPayload {
  title: string;
  province: string;
  city: string;
  street_address: string;
  plaque: string;
  unit: string | null;
  postal_code: string;
  email: string | null;
  notSelfRecipient: boolean;
  recipient_name: string;
  phone: string;
}

/** Converts Persian (۰-۹) and Arabic-Indic (٠-٩) digits to ASCII 0-9. */
export function normalizeDigits(value: string | null | undefined): string {
  return toAsciiDigits(String(value ?? ""));
}

/** Converts localized digits and strips non-digits, keeping up to 10 characters. */
export function normalizePostalCode(value: string | null | undefined): string {
  return normalizeDigits(value).replace(/\D/g, "").slice(0, 10);
}

/** True iff the normalized postal code consists of strictly 10 ASCII digits. */
export function isValidIranPostalCode(value: string | null | undefined): boolean {
  const normalized = normalizeDigits(value).replace(/[\s-]/g, "");
  return /^\d{10}$/.test(normalized);
}

/** Vuetify-compatible rule for Iranian 10-digit postal codes. */
export function postalCodeRule(value: string | null | undefined): true | string {
  if (!String(value ?? "").trim()) return "کد پستی الزامی است";
  return isValidIranPostalCode(value) ? true : "کد پستی باید ۱۰ رقم باشد";
}

/**
 * Checks whether an address's recipient matches the logged-in user's profile,
 * comparing trimmed names and normalized Iranian mobile numbers.
 */
export function isAddressSelfRecipient(
  addr: { recipient_name?: string | null; phone?: string | null },
  profile: { full_name?: string | null; phone_number?: string | null },
): boolean {
  const selfName = String(profile?.full_name ?? "").trim();
  const selfPhone = normalizeIranMobile(profile?.phone_number);
  const addrName = String(addr?.recipient_name ?? "").trim();
  const addrPhone = normalizeIranMobile(addr?.phone);
  return Boolean(selfName && selfPhone && addrName === selfName && addrPhone === selfPhone);
}

/** Formats a Persian single-line address cleanly. */
export function formatAddressLine(addr: {
  province?: string | null;
  city?: string | null;
  street_address?: string | null;
  plaque?: string | null;
  unit?: string | null;
}): string {
  const parts = [
    addr.province?.trim(),
    addr.city?.trim(),
    addr.street_address?.trim(),
    addr.plaque?.trim() ? `پلاک ${addr.plaque.trim()}` : "",
    addr.unit?.trim() ? `واحد ${addr.unit.trim()}` : "",
  ].filter(Boolean);
  return parts.join("، ");
}

/**
 * Checks whether an address form has all required valid values, including when
 * `profileName` or `profilePhone` is missing for a self-recipient.
 */
export function canSubmitAddressForm(
  form: Pick<AddressFormValues, "title" | "province" | "city" | "street_address" | "plaque" | "postal_code" | "recipient_name" | "phone" | "notSelfRecipient">,
  profileName?: string | null,
  profilePhone?: string | null,
): boolean {
  const baseValid =
    form.title.trim() &&
    form.province.trim() &&
    form.city.trim() &&
    form.street_address.trim() &&
    form.plaque.trim() &&
    isValidIranPostalCode(form.postal_code);

  if (!baseValid) return false;

  const trimmedProfileName = String(profileName ?? "").trim();
  const needsName = form.notSelfRecipient || !trimmedProfileName;
  const needsPhone = form.notSelfRecipient || !normalizeIranMobile(profilePhone);

  const hasName = needsName ? Boolean(form.recipient_name.trim()) : Boolean(trimmedProfileName);
  const hasPhone = needsPhone ? Boolean(normalizeIranMobile(form.phone)) : true;
  return hasName && hasPhone;
}

/** Allows same-origin relative redirect paths only (blocks //evil.com and /\evil.com). */
export function sanitizeRedirectPath(raw: string | null | undefined, fallback: string = "/"): string {
  const value = String(raw ?? "").trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
