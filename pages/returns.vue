<script setup lang="ts">
import { business } from "~/config/business";
import { POLICY_UPDATED, REFUND_TIME } from "~/config/sitePages";

definePageMeta({ ownContainer: true });
useSeoMeta({
  title: `رویه بازگشت کالا و انصراف | ${business.tradeName}`,
  description: `مهلت ۷ روز کاری انصراف از خرید در ${business.tradeName}، شیوه‌ی درخواست، هزینه‌ی بازگشت و زمان بازپرداخت.`,
});

const toc = [
  { id: "right", title: "حق انصراف" },
  { id: "request", title: "شیوه‌ی درخواست" },
  { id: "condition", title: "وضعیت کالا" },
  { id: "cost", title: "هزینه و بازپرداخت" },
  { id: "damaged", title: "کالای آسیب‌دیده یا اشتباه" },
];
</script>

<template>
  <InfoPolicyPage title="رویه بازگشت کالا و انصراف" :updated="POLICY_UPDATED" :toc="toc">
    <section id="right">
      <h2>حق انصراف</h2>
      <p>شما تا <strong>۷ روز کاری پس از تحویل کالا</strong> می‌توانید بدون ذکر دلیل و بدون پرداخت جریمه از خرید منصرف شوید. این حق بر اساس قانون تجارت الکترونیکی است و استثناهای آن فقط همان مواردی است که در مقررات مربوط تعیین شده است.</p>
    </section>

    <section id="request">
      <h2>شیوه‌ی درخواست</h2>
      <p>پیش از پایان مهلت، درخواست خود را به نشانی <a :href="`mailto:${business.email}`" dir="ltr">{{ business.email }}</a> یا از دیگر راه‌های صفحه‌ی <NuxtLink to="/contactus">تماس با ما</NuxtLink> بفرستید و این موارد را بنویسید:</p>
      <ul>
        <li>نام و نام خانوادگی و شماره‌ی تماس</li>
        <li>نام کالا و تاریخ تحویل</li>
        <li>شماره‌ی حساب یا کارت برای بازپرداخت</li>
      </ul>
      <p>نشانی و روش ارسال کالای برگشتی در پاسخ درخواست به شما اعلام می‌شود.</p>
    </section>

    <section id="condition">
      <h2>وضعیت کالا</h2>
      <p>کالا را همراه با همه‌ی متعلقات آن و، در صورت امکان، در بسته‌بندی اصلی برگردانید. برای کالاهای شکستنی، بسته‌بندی مناسب کنید تا در راه آسیب نبیند.</p>
    </section>

    <section id="cost">
      <h2>هزینه و بازپرداخت</h2>
      <ul>
        <li>در انصراف، تنها هزینه‌ای که بر عهده‌ی شماست هزینه‌ی ارسال کالای برگشتی است.</li>
        <li>کل مبلغ پرداخت‌شده {{ REFUND_TIME }} پس از دریافت کالای برگشتی بازگردانده می‌شود.</li>
      </ul>
    </section>

    <section id="damaged">
      <h2>کالای آسیب‌دیده یا اشتباه</h2>
      <p>اگر کالا آسیب‌دیده، معیوب یا متفاوت از سفارش بود، هرچه زودتر همراه با عکس به ما خبر دهید. در این حالت هزینه‌ی بازگشت کالا بر عهده‌ی فروشگاه است و به انتخاب شما، کالای سالم ارسال می‌شود یا کل مبلغ بازگردانده می‌شود.</p>
    </section>
  </InfoPolicyPage>
</template>
