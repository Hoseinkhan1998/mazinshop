// Information pages: used by the footer and by the side links of the policy layout.

export interface SitePage {
  to: string;
  label: string;
}

export const shoppingPages: SitePage[] = [
  { to: "/shopping-guide", label: "راهنمای خرید" },
  { to: "/shipping", label: "شیوه ارسال" },
  { to: "/payment", label: "شیوه و شرایط پرداخت" },
  { to: "/returns", label: "رویه بازگشت کالا و انصراف" },
  { to: "/faq", label: "سؤالات متداول" },
];

export const companyPages: SitePage[] = [
  { to: "/aboutus", label: "درباره ما" },
  { to: "/contactus", label: "تماس با ما" },
  { to: "/terms", label: "قوانین و مقررات" },
  { to: "/privacy", label: "حریم خصوصی" },
];

/** Change this date whenever the text of a policy page changes. */
export const POLICY_UPDATED = "2026-12-12";

/** The gateway is not connected yet; used by every page that talks about paying. */
export const PAYMENT_NOTICE = "درگاه پرداخت اینترنتی هنوز روی سایت فعال نیست و به‌زودی فعال می‌شود. تا آن زمان، روش پرداخت هنگام تأیید سفارش با شما هماهنگ می‌شود.";

/** Proposals waiting for the owner's approval. */
export const REFUND_TIME = "حداکثر ۳ روز کاری";
export const COMPLAINT_RESPONSE_TIME = "حداکثر ۳ روز کاری";
