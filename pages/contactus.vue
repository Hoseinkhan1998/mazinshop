<script setup lang="ts">
import { business } from "~/config/business";
import { COMPLAINT_RESPONSE_TIME } from "~/config/sitePages";

definePageMeta({ ownContainer: true });
useSeoMeta({
  title: `تماس با ما | ${business.tradeName}`,
  description: `راه‌های ارتباط با ${business.tradeName}، شیوه‌ی ثبت شکایت و زمان پاسخ‌گویی.`,
});

const toc = [
  { id: "channels", title: "راه‌های ارتباط" },
  { id: "complaint", title: "ثبت شکایت" },
];
</script>

<template>
  <InfoPolicyPage title="تماس با ما" :toc="toc">
    <section id="channels">
      <h2>راه‌های ارتباط</h2>
      <p>{{ business.tradeName }} — مسئول فروشگاه: {{ business.ownerName }}</p>
      <InfoContactList />
    </section>

    <section id="complaint">
      <h2>ثبت شکایت</h2>
      <p>اگر از سفارش، کالا یا رفتار ما شکایتی دارید، آن را به نشانی <a :href="`mailto:${business.email}`" dir="ltr">{{ business.email }}</a> بفرستید و این موارد را بنویسید:</p>
      <ul>
        <li>نام و نام خانوادگی و شماره‌ی تماس</li>
        <li>نام کالا و تاریخ سفارش (اگر شکایت درباره‌ی سفارش است)</li>
        <li>شرح موضوع و در صورت نیاز، تصویر</li>
      </ul>
      <p>پاسخ شکایت {{ COMPLAINT_RESPONSE_TIME }} پس از دریافت داده می‌شود. اگر از نتیجه راضی نبودید، حق پیگیری از مراجع قانونی ذی‌صلاح برای شما محفوظ است.</p>
    </section>
  </InfoPolicyPage>
</template>
