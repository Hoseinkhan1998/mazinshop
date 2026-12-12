<script setup lang="ts">
import { business } from "~/config/business";
import { POLICY_UPDATED } from "~/config/sitePages";

definePageMeta({ ownContainer: true });
useSeoMeta({
  title: `راهنمای خرید | ${business.tradeName}`,
  description: `مراحل خرید از ${business.tradeName}: پیدا کردن کالا، انتخاب تنوع، سبد خرید و هماهنگی سفارش و تحویل.`,
});

const toc = [
  { id: "find", title: "پیدا کردن کالا" },
  { id: "cart", title: "سبد خرید" },
  { id: "order", title: "نهایی کردن سفارش" },
  { id: "after", title: "تحویل و پس از آن" },
];
</script>

<template>
  <InfoPolicyPage title="راهنمای خرید" :updated="POLICY_UPDATED" :toc="toc">
    <section id="find">
      <h2>پیدا کردن کالا</h2>
      <ol>
        <li>در صفحه‌ی <NuxtLink to="/products">محصولات</NuxtLink> کالاها را ببینید و بر اساس دسته‌بندی، ویژگی‌ها و محدوده‌ی قیمت فیلتر کنید یا نام کالا را جست‌وجو کنید.</li>
        <li>روی کالا بزنید تا تصاویر، توضیحات، ویژگی‌ها و نظر کاربران را ببینید.</li>
        <li>تنوع دلخواه (مانند اندازه یا رنگ) و تعداد را انتخاب کنید. قیمت و موجودی هر تنوع جداگانه نمایش داده می‌شود.</li>
      </ol>
    </section>

    <section id="cart">
      <h2>سبد خرید</h2>
      <p>با دکمه‌ی «افزودن به سبد خرید»، کالا به <NuxtLink to="/shoppingcard">سبد خرید</NuxtLink> می‌رود. در سبد می‌توانید تعداد را تغییر دهید یا کالا را حذف کنید. سبد برای افزودن کالا نیازی به حساب کاربری ندارد و در همین مرورگر نگه داشته می‌شود.</p>
    </section>

    <section id="order">
      <h2>نهایی کردن سفارش</h2>
      <p>
        ثبت سفارش و پرداخت اینترنتی هنوز روی سایت فعال نیست. برای خرید، نام کالاها، تنوع و تعداد را با شماره‌ی <a :href="`tel:${business.mobile}`" dir="ltr">{{ business.mobile }}</a> ({{ business.workingHours }}) یا از راه‌های صفحه‌ی
        <NuxtLink to="/contactus">تماس با ما</NuxtLink> به ما اطلاع دهید.
      </p>
      <p>پیش از نهایی شدن سفارش، مبلغ کالا، <NuxtLink to="/shipping">هزینه و شیوه‌ی ارسال</NuxtLink> و <NuxtLink to="/payment">روش پرداخت</NuxtLink> به شما اعلام می‌شود. سفارش پس از تأیید فروشگاه قطعی است.</p>
    </section>

    <section id="after">
      <h2>تحویل و پس از آن</h2>
      <p>هنگام دریافت، بسته را بررسی کنید. تا ۷ روز کاری پس از تحویل می‌توانید بدون ذکر دلیل از خرید منصرف شوید؛ جزئیات در <NuxtLink to="/returns">رویه بازگشت کالا و انصراف</NuxtLink> آمده است.</p>
    </section>
  </InfoPolicyPage>
</template>
