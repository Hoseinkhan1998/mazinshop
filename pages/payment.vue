<script setup lang="ts">
import { business } from "~/config/business";
import { POLICY_UPDATED, REFUND_TIME } from "~/config/sitePages";

definePageMeta({ ownContainer: true });
useSeoMeta({
  title: `شیوه و شرایط پرداخت | ${business.tradeName}`,
  description: `روش و زمان پرداخت سفارش‌های ${business.tradeName} و شیوه‌ی بازگرداندن وجه.`,
});

const { methods, cashOnDelivery } = business.payment;

const toc = [
  { id: "methods", title: "روش پرداخت" },
  { id: "time", title: "زمان پرداخت" },
  { id: "refund", title: "بازگرداندن وجه" },
];
</script>

<template>
  <InfoPolicyPage title="شیوه و شرایط پرداخت" :updated="POLICY_UPDATED" :toc="toc">
    <section id="methods">
      <h2>روش پرداخت</h2>
      <p>در حال حاضر درگاه پرداخت اینترنتی روی سایت فعال نیست.</p>
      <template v-if="methods.length">
        <p>روش‌های پرداخت:</p>
        <ul>
          <li v-for="method in methods" :key="method">{{ method }}</li>
        </ul>
      </template>
      <p v-else>روش پرداخت پیش از نهایی شدن سفارش به شما اعلام می‌شود.</p>
      <p v-if="cashOnDelivery">امکان پرداخت در محل هنگام تحویل کالا فراهم است.</p>
    </section>

    <section id="time">
      <h2>زمان پرداخت</h2>
      <p>پرداخت پس از آن انجام می‌شود که کالا، مبلغ نهایی و هزینه‌ی ارسال به شما اعلام و سفارش تأیید شده باشد. رسید پرداخت را تا پایان مهلت انصراف نگه دارید.</p>
    </section>

    <section id="refund">
      <h2>بازگرداندن وجه</h2>
      <ul>
        <li>در صورت انصراف از خرید، کل مبلغ پرداخت‌شده {{ REFUND_TIME }} پس از دریافت کالای برگشتی بازگردانده می‌شود. جزئیات در <NuxtLink to="/returns">رویه بازگشت کالا و انصراف</NuxtLink> آمده است.</li>
        <li>اگر فروشگاه نتواند کالا را تحویل دهد، مبلغ پرداخت‌شده فوراً بازگردانده می‌شود.</li>
        <li>وجه به حساب یا کارتی که با آن پرداخت کرده‌اید واریز می‌شود، مگر خودتان حساب دیگری به نام خود اعلام کنید.</li>
      </ul>
    </section>
  </InfoPolicyPage>
</template>
