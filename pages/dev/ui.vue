<script setup lang="ts">
// DEV ONLY review page for the design tokens and base components (see DESIGN.md).
import { ref } from "vue";
import { brand, semantic } from "~/theme/colors";
import { useToast, type ToastType } from "~/composables/useToast";

if (!useRuntimeConfig().public.devLoginEnabled) {
  throw createError({ statusCode: 404, statusMessage: "Page Not Found", fatal: true });
}
useSeoMeta({ title: "UI (dev)", robots: "noindex" });

const { trigger } = useToast();

const colors = [...Object.entries(brand).map(([step, hex]) => [`brand-${step}`, hex]), ...Object.entries(semantic)];
const radii = ["rounded-control", "rounded-input", "rounded-card", "rounded-panel"];
const shadows = ["shadow-resting", "shadow-hover", "shadow-overlay"];
const zIndexes = ["--z-fab", "--z-bottom-bar", "--z-header", "--z-overlay", "--z-toast"];

const image = "/images/type-default.jpg";
const second = "/images/hero-default.jpg";
const longTitle = "جار شیشه‌ای چهارگوش با درب چوبی دست‌ساز مناسب آشپزخانه‌های مدرن و کلاسیک، بسته‌بندی هدیه سایز بزرگ";
const cards = [
  { name: "عادی با تصویر دوم", product: { id: 63, title: "گلدان سرامیکی", image_urls: [image, second], product_variants: [{ price: 180000, stock_quantity: 8 }] }, category: "دکوراسیون" },
  { name: "عنوان بلند و تخفیف", product: { id: 63, title: longTitle, image_urls: [second], product_variants: [{ price: 300000, discounted_price: 120000, discount_percent: 60, stock_quantity: 4 }] }, category: "ظروف" },
  { name: "قیمت خیلی بزرگ", product: { id: 63, title: "میز ناهارخوری", image_urls: [image], product_variants: [{ price: 9876543210, discounted_price: 8765432100, discount_percent: 11, stock_quantity: 1 }] }, category: "مبلمان" },
  { name: "موجودی کم", product: { id: 63, title: "شمعدان برنجی", image_urls: [second], product_variants: [{ price: 95000, stock_quantity: 2 }] }, lowStock: "تنها ۲ عدد باقی مانده" },
  { name: "ناموجود", product: { id: 63, title: "رومیزی کتان", image_urls: [second, image], product_variants: [{ price: 210000, stock_quantity: 0 }] } },
];

const quantity = ref(2);
const limited = ref(3);
const emptyClicks = ref(0);

const sheet = ref(false);
const persistentSheet = ref(false);
const confirm = ref<null | "danger" | "warning" | "primary">(null);
const loading = ref(false);
const runConfirm = () => {
  loading.value = true;
  setTimeout(() => {
    loading.value = false;
    confirm.value = null;
    trigger("انجام شد", "success");
  }, 1500);
};

const toast = (type: ToastType) => trigger(type === "error" ? "خطایی رخ داد؛ لطفاً دوباره تلاش کنید و اگر ادامه داشت با پشتیبانی تماس بگیرید." : "پیام آزمایشی", type);
</script>

<template>
  <div class="page-container flex flex-col gap-10">
    <h1 class="page-title">سیستم طراحی (فقط توسعه)</h1>

    <section class="flex flex-col gap-3">
      <h2 class="section-title">رنگ‌ها</h2>
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        <div v-for="[name, hex] in colors" :key="name" class="overflow-hidden rounded-input border-[1px] border-stone-200">
          <div class="h-14" :style="{ background: hex }"></div>
          <p class="p-2 text-xs" dir="ltr">{{ name }}<br />{{ hex }}</p>
        </div>
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="section-title">گردی، سایه، لایه‌ها</h2>
      <div class="flex flex-wrap gap-4">
        <div v-for="r in radii" :key="r" class="flex h-20 w-32 items-center justify-center bg-brand-100 text-xs" :class="r" dir="ltr">{{ r }}</div>
      </div>
      <div class="flex flex-wrap gap-6">
        <div v-for="s in shadows" :key="s" class="flex h-20 w-32 items-center justify-center rounded-card bg-[#fff] text-xs" :class="s" dir="ltr">{{ s }}</div>
      </div>
      <p class="flex flex-wrap gap-3 text-xs" dir="ltr">
        <span v-for="z in zIndexes" :key="z" class="rounded-control bg-stone-100 px-2 py-1">{{ z }}</span>
      </p>
    </section>

    <section class="flex flex-col gap-2">
      <h2 class="section-title">تایپوگرافی</h2>
      <p class="page-title">عنوان صفحه (page-title)</p>
      <p class="section-title">عنوان بخش (section-title)</p>
      <p class="max-w-xl leading-body">متن بدنه با فاصله‌ی خط ۱٫۸. فروشگاه اینترنتی مزین‌شاپ محصولات دکوراسیون خانه را عرضه می‌کند؛ این پاراگراف برای بررسی خوانایی فونت ساحل است.</p>
      <p class="flex flex-wrap gap-4">
        <span class="font-normal">وزن ۴۰۰</span><span class="font-bold">وزن ۷۰۰</span><span class="font-black">وزن ۹۰۰</span><span class="text-xs">حداقل اندازه ۱۲px</span>
      </p>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="section-title">دکمه‌ها و ورودی‌های Vuetify</h2>
      <div class="flex flex-wrap items-center gap-3">
        <v-btn color="primary" height="44">اصلی</v-btn>
        <v-btn color="primary" variant="outlined" height="44">خطی</v-btn>
        <v-btn color="primary" variant="text" height="44">متنی</v-btn>
        <v-btn color="error" height="44">حذف</v-btn>
        <v-btn color="primary" height="44" disabled>غیرفعال</v-btn>
        <v-btn color="primary" height="44" loading>در حال ارسال</v-btn>
        <v-btn color="primary" class="rounded-2xl p-6" height="auto">rounded-2xl p-6</v-btn>
      </div>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <v-text-field label="نام" hide-details />
        <v-select label="شهر" :items="['تهران', 'اصفهان']" hide-details />
        <v-combobox label="برچسب" :items="['چوب', 'شیشه']" hide-details />
        <v-textarea label="توضیحات" rows="2" hide-details />
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="section-title">PriceTag</h2>
      <div class="flex flex-wrap items-end gap-8">
        <UiPriceTag v-for="s in ['sm', 'md', 'lg'] as const" :key="s" :size="s" :price="120000" :original-price="300000" :percent="60" />
        <UiPriceTag :price="45000" />
        <UiPriceTag :price="9876543210" :original-price="12345678900" :percent="20" size="lg" />
        <UiPriceTag :price="45000" out-of-stock />
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="section-title">ProductCard</h2>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <div v-for="c in cards" :key="c.name" class="flex flex-col gap-2">
          <p class="text-xs text-stone-500">{{ c.name }}</p>
          <ProductCard class="flex-1" :product="c.product" :category-name="c.category" :low-stock-text="c.lowStock" />
        </div>
      </div>
      <h3 class="font-bold">اسکلت بارگذاری</h3>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <ProductCardSkeleton with-category />
        <ProductCardSkeleton />
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="section-title">QuantityStepper</h2>
      <div class="flex flex-wrap items-center gap-4">
        <UiQuantityStepper v-model="quantity" />
        <UiQuantityStepper v-model="limited" :min="1" :max="3" label="تعداد (حداکثر ۳)" />
        <UiQuantityStepper :model-value="1" />
        <UiQuantityStepper :model-value="5" disabled />
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="section-title">EmptyState</h2>
      <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
        <UiEmptyState class="rounded-card border-[1px] border-brand-200" icon="mdi-cart-outline" title="سبد خرید خالی است" description="هنوز کالایی اضافه نکرده‌اید." action-label="مشاهده محصولات" action-to="/products" />
        <UiEmptyState class="rounded-card border-[1px] border-brand-200" icon="mdi-magnify" title="نتیجه‌ای پیدا نشد" :description="`رویداد: ${emptyClicks}`" action-label="پاک کردن فیلترها" @action="emptyClicks++" />
        <UiEmptyState class="rounded-card border-[1px] border-brand-200" title="بدون دکمه" />
      </div>
    </section>

    <section class="flex flex-col gap-3">
      <h2 class="section-title">دیالوگ‌ها و توست</h2>
      <div class="flex flex-wrap gap-3">
        <v-btn color="primary" height="44" data-testid="open-sheet" @click="sheet = true">دیالوگ با متن بلند</v-btn>
        <v-btn color="primary" height="44" data-testid="open-persistent" @click="persistentSheet = true">دیالوگ persistent</v-btn>
        <v-btn color="error" height="44" data-testid="open-danger" @click="confirm = 'danger'">تأیید خطر</v-btn>
        <v-btn color="warning" height="44" data-testid="open-warning" @click="confirm = 'warning'">تأیید هشدار</v-btn>
        <v-btn color="primary" height="44" variant="outlined" data-testid="open-primary" @click="confirm = 'primary'">تأیید عادی</v-btn>
        <v-btn variant="outlined" height="44" data-testid="toast-success" @click="toast('success')">توست موفق</v-btn>
        <v-btn variant="outlined" height="44" data-testid="toast-error" @click="toast('error')">توست خطا</v-btn>
        <v-btn variant="outlined" height="44" data-testid="toast-info" @click="toast('info')">توست اطلاع</v-btn>
      </div>
    </section>

    <UiResponsiveDialog v-model="sheet" title="دیالوگ ریسپانسیو">
      <p v-for="i in 14" :key="i" class="mb-3">پاراگراف {{ i }}: بدنه اسکرول می‌خورد ولی عنوان و دکمه‌ها ثابت می‌مانند.</p>
      <template #actions>
        <v-btn variant="text" height="44" @click="sheet = false">انصراف</v-btn>
        <v-btn color="primary" height="44" @click="sheet = false">ذخیره</v-btn>
      </template>
    </UiResponsiveDialog>
    <UiResponsiveDialog v-model="persistentSheet" title="persistent" persistent>
      <p>با کلیک بیرون یا Escape بسته نمی‌شود.</p>
    </UiResponsiveDialog>
    <UiConfirmDialog
      :model-value="confirm !== null"
      :tone="confirm ?? 'primary'"
      :loading="loading"
      title="تأیید عملیات"
      message="آیا از انجام این کار مطمئن هستید؟"
      confirm-label="بله، انجام بده"
      @update:model-value="confirm = null"
      @confirm="runConfirm" />
  </div>
</template>
