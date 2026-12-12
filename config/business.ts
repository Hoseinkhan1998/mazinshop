// Single source of business information shown on the site.
// Leave unknown values empty: the UI hides whatever depends on an empty value. Never invent one.

export interface BusinessInfo {
  tradeName: string;
  ownerName: string;
  email: string;
  mobile: string;
  landline: string;
  address: string;
  postalCode: string;
  workingHours: string;
  /** full https:// links */
  social: { instagram: string; telegram: string; whatsapp: string };
  shipping: { methods: string[]; areas: string; cost: string; deliveryTime: string };
  payment: { methods: string[]; cashOnDelivery: boolean };
  /** eNAMAD badge: the `href` and image `src` from the code eNAMAD issues */
  enamad: { link: string; image: string };
}

export const business: BusinessInfo = {
  tradeName: "مزین شاپ",
  ownerName: "حسین مزینانی",
  email: "info@mazzinshop.ir",
  mobile: "09358203460",
  landline: "",
  address: "",
  postalCode: "1745693993",
  workingHours: "همه‌روزه از ۹ صبح تا ۹ شب",
  social: { instagram: "", telegram: "", whatsapp: "" },
  shipping: { methods: ["پست"], areas: "", cost: "بر اساس تعرفه‌ی شرکت ملی پست", deliveryTime: "" },
  payment: { methods: [], cashOnDelivery: false },
  enamad: { link: "", image: "" },
};

/** Persian names of the values the owner still has to provide (shown in development only). */
export function missingBusinessValues(info: BusinessInfo): string[] {
  const checks: [string, boolean][] = [
    ["موبایل", !info.mobile],
    ["تلفن ثابت (اختیاری)", !info.landline],
    ["نشانی", !info.address],
    ["کد پستی", !info.postalCode],
    ["ساعت پاسخ‌گویی", !info.workingHours],
    ["شبکه‌های اجتماعی (اختیاری)", !Object.values(info.social).some(Boolean)],
    ["روش‌های ارسال", !info.shipping.methods.length],
    ["محدوده‌ی ارسال", !info.shipping.areas],
    ["هزینه‌ی ارسال", !info.shipping.cost],
    ["زمان تحویل", !info.shipping.deliveryTime],
    ["روش‌های پرداخت", !info.payment.methods.length],
    ["نماد اعتماد", !info.enamad.link || !info.enamad.image],
  ];
  return checks.filter(([, missing]) => missing).map(([label]) => label);
}
