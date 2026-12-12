<script setup lang="ts">
import { business } from "~/config/business";
import { POLICY_UPDATED } from "~/config/sitePages";

definePageMeta({ ownContainer: true });
useSeoMeta({
  title: `شیوه ارسال | ${business.tradeName}`,
  description: `ارسال سفارش‌های ${business.tradeName}: روش و هزینه‌ی ارسال، زمان تحویل و بررسی مرسوله هنگام دریافت.`,
});

const { methods, areas, cost, deliveryTime } = business.shipping;

const toc = [
  { id: "method", title: "روش و محدوده‌ی ارسال" },
  { id: "cost", title: "هزینه و زمان تحویل" },
  { id: "check", title: "بررسی هنگام دریافت" },
];
</script>

<template>
  <InfoPolicyPage title="شیوه ارسال" :updated="POLICY_UPDATED" :toc="toc">
    <section id="method">
      <h2>روش و محدوده‌ی ارسال</h2>
      <template v-if="methods.length">
        <p>سفارش‌ها با این روش‌ها ارسال می‌شوند:</p>
        <ul>
          <li v-for="method in methods" :key="method">{{ method }}</li>
        </ul>
      </template>
      <p v-else>روش ارسال متناسب با نشانی شما و نوع کالا، پیش از نهایی شدن سفارش با شما هماهنگ می‌شود.</p>
      <p v-if="areas">محدوده‌ی ارسال: {{ areas }}</p>
    </section>

    <section id="cost">
      <h2>هزینه و زمان تحویل</h2>
      <p v-if="cost">هزینه‌ی ارسال {{ cost }} است، در قیمت کالا نیست و پیش از نهایی شدن سفارش به شما اعلام می‌شود.</p>
      <p v-else>هزینه‌ی ارسال در قیمت کالا نیست و پیش از نهایی شدن سفارش به شما اعلام می‌شود.</p>
      <p v-if="deliveryTime">زمان تحویل: {{ deliveryTime }}</p>
      <p v-else>زمان تحویل نیز پیش از نهایی شدن سفارش به شما اعلام می‌شود.</p>
      <p>اگر ارسال در زمان اعلام‌شده ممکن نباشد، به شما اطلاع می‌دهیم. اگر نتوانیم کالا را تحویل دهیم، مبلغ پرداختی فوراً بازگردانده می‌شود.</p>
    </section>

    <section id="check">
      <h2>بررسی هنگام دریافت</h2>
      <ul>
        <li>پیش از تحویل گرفتن، ظاهر بسته را از نظر پارگی، له‌شدگی یا باز شدن بررسی کنید.</li>
        <li>پس از باز کردن، کالا و تعداد آن را با سفارش خود تطبیق دهید.</li>
        <li>در صورت آسیب‌دیدگی یا اشتباه، از بسته و کالا عکس بگیرید و طبق <NuxtLink to="/returns">رویه بازگشت کالا</NuxtLink> به ما خبر دهید.</li>
      </ul>
    </section>
  </InfoPolicyPage>
</template>
