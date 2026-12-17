<script setup lang="ts">
// Every configured contact channel as a clickable row; empty values render nothing.
import { business } from "~/config/business";
import { normalizeIranMobile } from "~/utils/phone";

interface Channel {
  icon: string;
  label: string;
  value: string;
  href?: string;
  ltr?: boolean;
}

const props = defineProps<{ dark?: boolean }>();

const phoneHref = (v: string) => `tel:${normalizeIranMobile(v) ?? v.replace(/[^\d+]/g, "")}`;

const channels: Channel[] = [
  { icon: "mdi-email-outline", label: "ایمیل", value: business.email, href: `mailto:${business.email}`, ltr: true },
  { icon: "mdi-cellphone", label: "موبایل", value: business.mobile, href: phoneHref(business.mobile), ltr: true },
  { icon: "mdi-phone-outline", label: "تلفن ثابت", value: business.landline, href: phoneHref(business.landline), ltr: true },
  { icon: "mdi-whatsapp", label: "واتساپ", value: business.social.whatsapp && "واتساپ", href: business.social.whatsapp },
  { icon: "mdi-send-outline", label: "تلگرام", value: business.social.telegram && "تلگرام", href: business.social.telegram },
  { icon: "mdi-instagram", label: "اینستاگرام", value: business.social.instagram && "اینستاگرام", href: business.social.instagram },
  { icon: "mdi-map-marker-outline", label: "نشانی", value: business.address },
  { icon: "mdi-mailbox-outline", label: "کد پستی", value: business.postalCode, ltr: true },
  { icon: "mdi-clock-outline", label: "ساعت پاسخ‌گویی", value: business.workingHours },
].filter((c) => c.value);
</script>

<template>
  <ul class="!ps-0 !list-none">
    <li v-for="channel in channels" :key="channel.label" class="flex items-center gap-3 min-h-11">
      <v-icon :icon="channel.icon" size="20" class="shrink-0" :class="props.dark ? 'text-brand-400' : 'text-primary'" />
      <span class="shrink-0" :class="props.dark ? 'text-stone-300' : 'text-stone-600'">{{ channel.label }}:</span>
      <a
        v-if="channel.href"
        :href="channel.href"
        :target="channel.href.startsWith('http') ? '_blank' : undefined"
        :rel="channel.href.startsWith('http') ? 'noopener' : undefined"
        :dir="channel.ltr ? 'ltr' : undefined"
        class="inline-flex items-center min-h-11 min-w-11 max-w-full break-all underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-brand-400"
        :class="props.dark ? 'text-stone-200 hover:text-white' : ''"
        >{{ channel.value }}</a
      >
      <span v-else :dir="channel.ltr ? 'ltr' : undefined" class="min-w-0 wrap-anywhere">{{ channel.value }}</span>
    </li>
  </ul>
</template>
