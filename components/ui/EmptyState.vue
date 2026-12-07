<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    title: string;
    icon?: string;
    description?: string;
    actionLabel?: string;
    /** when set the action is a link, otherwise it emits `action` */
    actionTo?: string;
  }>(),
  { icon: "mdi-package-variant" },
);
const emit = defineEmits<{ action: [] }>();

const onAction = () => {
  if (!props.actionTo) emit("action");
};
</script>

<template>
  <div class="flex flex-col items-center gap-3 px-4 py-12 text-center">
    <div class="flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-brand-500">
      <v-icon :icon="icon" size="40" aria-hidden="true" />
    </div>
    <h2 class="section-title text-stone-800">{{ title }}</h2>
    <p v-if="description" class="max-w-md text-sm leading-body text-stone-600">{{ description }}</p>
    <v-btn v-if="actionLabel" :to="actionTo" color="primary" variant="flat" height="44" class="mt-2" @click="onAction">{{ actionLabel }}</v-btn>
  </div>
</template>
