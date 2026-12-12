<script setup lang="ts">
import { business } from "~/config/business";
import { PAYMENT_NOTICE, REFUND_TIME, COMPLAINT_RESPONSE_TIME } from "~/config/sitePages";

definePageMeta({ ownContainer: true });
useSeoMeta({
  title: `سؤالات متداول | ${business.tradeName}`,
  description: `پاسخ پرسش‌های رایج درباره‌ی سفارش، ارسال، پرداخت و بازگشت کالا در ${business.tradeName}.`,
});

const items = [
  {
    q: "چطور سفارش بدهم؟",
    a: "کالا را انتخاب کنید و به سبد خرید اضافه کنید. ثبت سفارش و پرداخت اینترنتی هنوز روی سایت فعال نیست؛ برای خرید با شماره‌ی " + business.mobile + " تماس بگیرید.",
    to: "/shopping-guide",
    link: "راهنمای خرید",
  },
  { q: "برای دیدن کالاها و سبد خرید باید ثبت‌نام کنم؟", a: "خیر. بدون حساب کاربری می‌توانید کالاها را ببینید و به سبد اضافه کنید.", to: "/privacy", link: "حریم خصوصی" },
  {
    q: "هزینه و زمان ارسال چقدر است؟",
    a: [business.shipping.methods.length && `ارسال با ${business.shipping.methods.join("، ")}.`, business.shipping.cost && `هزینه‌ی ارسال ${business.shipping.cost} است.`, business.shipping.deliveryTime && `زمان تحویل: ${business.shipping.deliveryTime}.`].filter(Boolean).join(" ") || "هزینه و زمان ارسال پیش از نهایی شدن سفارش به شما اعلام می‌شود.",
    to: "/shipping",
    link: "شیوه ارسال",
  },
  {
    q: "چطور پرداخت کنم؟",
    a: business.payment.methods.length ? `روش‌های پرداخت: ${business.payment.methods.join("، ")}.` : PAYMENT_NOTICE,
    to: "/payment",
    link: "شیوه و شرایط پرداخت",
  },
  {
    q: "می‌توانم کالا را برگردانم؟",
    a: "بله. تا ۷ روز کاری پس از تحویل می‌توانید بدون ذکر دلیل از خرید منصرف شوید و فقط هزینه‌ی ارسال برگشت با شماست.",
    to: "/returns",
    link: "رویه بازگشت کالا و انصراف",
  },
  { q: "وجه من کِی برمی‌گردد؟", a: `${REFUND_TIME} پس از دریافت کالای برگشتی.`, to: "/returns", link: "رویه بازگشت کالا و انصراف" },
  { q: "کالای آسیب‌دیده یا اشتباه رسیده است؛ چه کنم؟", a: "از بسته و کالا عکس بگیرید و هرچه زودتر به ما خبر دهید. هزینه‌ی بازگشت در این حالت با فروشگاه است.", to: "/returns", link: "رویه بازگشت کالا و انصراف" },
  { q: "شکایت خود را کجا ثبت کنم؟", a: `از راه‌های صفحه‌ی تماس با ما. پاسخ ${COMPLAINT_RESPONSE_TIME} داده می‌شود.`, to: "/contactus", link: "تماس با ما" },
];
</script>

<template>
  <InfoPolicyPage title="سؤالات متداول">
    <details v-for="item in items" :key="item.q" class="group border-b border-brand-200">
      <summary class="flex items-center justify-between gap-3 min-h-12 py-2 cursor-pointer list-none font-bold text-stone-900 [&::-webkit-details-marker]:hidden">
        {{ item.q }}
        <v-icon icon="mdi-chevron-down" size="20" class="shrink-0 transition-transform motion-reduce:transition-none group-open:rotate-180" />
      </summary>
      <div class="pb-3">
        <p>{{ item.a }}</p>
        <p><NuxtLink :to="item.to">{{ item.link }}</NuxtLink></p>
      </div>
    </details>
  </InfoPolicyPage>
</template>
