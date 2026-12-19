<script setup lang="ts">
import { computed } from "vue";
import { formatAddressLine, type AddressRecord } from "~/utils/address";

const props = withDefaults(
  defineProps<{
    address: AddressRecord;
    selectable?: boolean;
    selected?: boolean;
    busy?: boolean;
  }>(),
  {
    selectable: false,
    selected: false,
    busy: false,
  },
);

const emit = defineEmits<{
  select: [id: number];
  edit: [address: AddressRecord];
  delete: [id: number];
  "set-default": [id: number];
}>();

const addressLine = computed(() => formatAddressLine(props.address));
</script>

<template>
  <article
    class="rounded-card border bg-[#fff] p-4 shadow-resting transition-colors motion-reduce:transition-none"
    :class="selected ? 'border-primary border-[2px] bg-brand-50/40' : 'border-brand-200 hover:border-brand-400'">
    <div class="flex items-start gap-3">
      <!-- Selectable radio button -->
      <button
        v-if="selectable"
        type="button"
        role="radio"
        :aria-checked="selected"
        :aria-label="`انتخاب آدرس ${address.title}`"
        :disabled="busy"
        class="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50"
        @click="emit('select', address.id)">
        <span
          class="flex h-5 w-5 items-center justify-center rounded-full border-[2px]"
          :class="selected ? 'border-primary' : 'border-stone-400'">
          <span v-if="selected" class="h-2.5 w-2.5 rounded-full bg-primary"></span>
        </span>
      </button>

      <!-- Address content -->
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <h3 class="text-sm font-bold text-stone-900 sm:text-base">{{ address.title }}</h3>
          <span
            v-if="address.is_default"
            class="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-800">
            <v-icon icon="mdi-star" size="14" aria-hidden="true" />
            پیش‌فرض
          </span>
        </div>

        <p class="mt-1.5 text-xs leading-body text-stone-700 sm:text-sm wrap-anywhere">
          {{ addressLine }}
        </p>

        <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
          <span>گیرنده: <strong class="font-bold text-stone-800">{{ address.recipient_name }}</strong></span>
          <span>موبایل: <strong class="font-bold text-stone-800" dir="ltr">{{ address.phone }}</strong></span>
          <span v-if="address.postal_code">کد پستی: <strong class="font-bold text-stone-800" dir="ltr">{{ address.postal_code }}</strong></span>
        </div>
      </div>
    </div>

    <!-- Accessible action buttons -->
    <div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-brand-200/70 pt-3">
      <div>
        <button
          v-if="!address.is_default"
          type="button"
          :disabled="busy"
          :aria-label="`انتخاب ${address.title} به عنوان پیش‌فرض`"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-control border-[1px] border-brand-200 bg-brand-50 px-3 text-xs font-bold text-brand-800 cursor-pointer transition-colors hover:border-primary hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none"
          @click="emit('set-default', address.id)">
          <v-icon icon="mdi-star-outline" size="18" aria-hidden="true" />
          انتخاب به عنوان پیش‌فرض
        </button>
      </div>

      <div class="flex items-center gap-1">
        <button
          type="button"
          :disabled="busy"
          :aria-label="`ویرایش آدرس ${address.title}`"
          class="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-control px-2.5 text-xs font-bold text-primary cursor-pointer hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50"
          @click="emit('edit', address)">
          <v-icon icon="mdi-pencil-outline" size="18" aria-hidden="true" />
          <span class="hidden sm:inline">ویرایش</span>
        </button>

        <button
          type="button"
          :disabled="busy"
          :aria-label="`حذف آدرس ${address.title}`"
          class="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-control px-2.5 text-xs font-bold text-error cursor-pointer hover:bg-error/10 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:opacity-50"
          @click="emit('delete', address.id)">
          <v-icon icon="mdi-delete-outline" size="18" aria-hidden="true" />
          <span class="hidden sm:inline">حذف</span>
        </button>
      </div>
    </div>
  </article>
</template>
