<script setup lang="ts">
import { computed } from "vue";

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: "danger" | "warning" | "primary";
    /** the confirm action is running: buttons are locked */
    loading?: boolean;
  }>(),
  { confirmLabel: "تأیید", cancelLabel: "انصراف", tone: "primary", loading: false },
);
const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  /** the parent closes the dialog when its work is done */
  confirm: [];
  cancel: [];
  afterLeave: [];
}>();

const TONES = {
  danger: { button: "error", icon: "mdi-alert-outline", iconColor: "warning" },
  warning: { button: "warning", icon: "mdi-alert-outline", iconColor: "warning" },
  primary: { button: "primary", icon: "mdi-help-circle-outline", iconColor: "primary" },
} as const;
const style = computed(() => TONES[props.tone]);

const cancel = () => {
  emit("update:modelValue", false);
  emit("cancel");
};
// a loading v-btn still reacts to the keyboard, so block a second confirm here
const confirm = () => {
  if (!props.loading) emit("confirm");
};
</script>

<template>
  <UiResponsiveDialog :model-value="modelValue" :title="title" :max-width="400" :close-disabled="loading" persistent @update:model-value="cancel" @after-leave="emit('afterLeave')">
    <template #icon>
      <v-icon :icon="style.icon" :color="style.iconColor" aria-hidden="true" />
    </template>
    <p aria-live="polite">{{ message }}</p>
    <template #actions>
      <v-btn variant="text" height="44" :disabled="loading" @click="cancel">{{ cancelLabel }}</v-btn>
      <v-btn :color="style.button" variant="flat" height="44" :loading="loading" @click="confirm">{{ confirmLabel }}</v-btn>
    </template>
  </UiResponsiveDialog>
</template>
