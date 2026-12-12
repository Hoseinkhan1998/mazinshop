<script setup lang="ts">
import { business } from "~/config/business";

definePageMeta({ ownContainer: true });
useSeoMeta({
  title: `درباره ما | ${business.tradeName}`,
  description: `${business.tradeName} فروشگاه اینترنتی لوازم و متریال دکوراسیون خانه است؛ با شیوه‌ی کار فروشگاه و مسئول آن آشنا شوید.`,
});

const toc = [
  { id: "what", title: "چه می‌فروشیم" },
  { id: "who", title: "مسئول فروشگاه" },
  { id: "how", title: "شیوه‌ی کار" },
];
</script>

<template>
  <InfoPolicyPage title="درباره ما" :toc="toc">
    <section id="what">
      <h2>چه می‌فروشیم</h2>
      <p>{{ business.tradeName }} فروشگاه اینترنتی لوازم و متریال دکوراسیون خانه است. فهرست کالاهای موجود، به تفکیک دسته‌بندی، در صفحه‌ی <NuxtLink to="/products">محصولات</NuxtLink> در دسترس است.</p>
    </section>

    <section id="who">
      <h2>مسئول فروشگاه</h2>
      <p>مسئولیت {{ business.tradeName }} بر عهده‌ی {{ business.ownerName }} است. راه‌های ارتباطی در صفحه‌ی <NuxtLink to="/contactus">تماس با ما</NuxtLink> آمده است.</p>
    </section>

    <section id="how">
      <h2>شیوه‌ی کار</h2>
      <p>برای هر کالا، تصاویر، ویژگی‌ها، قیمت به تومان و وضعیت موجودی روی صفحه‌ی همان کالا نمایش داده می‌شود. می‌توانید کالاها را به سبد خرید اضافه کنید و مراحل بعد را در <NuxtLink to="/shopping-guide">راهنمای خرید</NuxtLink> بخوانید.</p>
      <p>شرایط <NuxtLink to="/returns">بازگشت کالا و انصراف از خرید</NuxtLink> و <NuxtLink to="/privacy">حفاظت از اطلاعات شخصی</NuxtLink> نیز منتشر شده است.</p>
    </section>
  </InfoPolicyPage>
</template>
