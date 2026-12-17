<script setup lang="ts">
// Bottom sheet below 640px, centred dialog above. Title and actions stay put, the body scrolls.
import { useId } from "vue";
import { useDisplay } from "vuetify";

withDefaults(
  defineProps<{
    modelValue: boolean;
    title: string;
    maxWidth?: number | string;
    /** ignore outside clicks and Escape; the close button still works */
    persistent?: boolean;
    closeDisabled?: boolean;
  }>(),
  { maxWidth: 480, persistent: false, closeDisabled: false },
);
const emit = defineEmits<{ "update:modelValue": [value: boolean]; afterLeave: [] }>();

// `xs` is "below the sm threshold" = below 640px (see vuetify.config.ts)
const { xs } = useDisplay();
const titleId = useId();
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    :persistent="persistent"
    :max-width="xs ? undefined : maxWidth"
    :transition="xs ? 'dialog-bottom-transition' : 'dialog-transition'"
    :content-class="xs ? 'ui-sheet' : 'ui-dialog'"
    :aria-labelledby="titleId"
    @update:model-value="emit('update:modelValue', $event)"
    @after-leave="emit('afterLeave')">
    <div class="ui-dialog-panel flex min-h-0 flex-col overflow-hidden bg-[#fff] text-stone-800 shadow-overlay">
      <div class="flex items-center gap-2 pt-3 ps-5 pe-2">
        <slot name="icon" />
        <h2 :id="titleId" class="flex-1 text-lg font-bold leading-heading">{{ title }}</h2>
        <button
          type="button"
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-stone-500 cursor-pointer hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default disabled:text-stone-300"
          aria-label="بستن"
          :disabled="closeDisabled"
          @click="emit('update:modelValue', false)">
          <v-icon icon="mdi-close" aria-hidden="true" />
        </button>
      </div>
      <div v-if="$slots.default" class="min-h-0 flex-1 overflow-y-auto px-5 py-3 text-sm leading-body">
        <slot />
      </div>
      <div v-if="$slots.actions" class="ui-dialog-actions flex flex-wrap justify-end gap-2 border-t-[1px] border-stone-200 px-5 pt-3">
        <slot name="actions" />
      </div>
    </div>
  </v-dialog>
</template>

<!-- not scoped: the dialog is teleported to <body> -->
<style>
.v-dialog > .v-overlay__content.ui-sheet {
  align-self: flex-end;
  width: 100%;
  max-width: 100%;
  max-height: 90dvh;
  margin: 0;
}
.v-dialog > .v-overlay__content.ui-dialog {
  max-height: 90dvh;
}
.ui-sheet .ui-dialog-panel {
  border-radius: var(--radius-panel) var(--radius-panel) 0 0;
}
.ui-dialog .ui-dialog-panel {
  border-radius: var(--radius-panel);
}
.ui-dialog-actions {
  padding-bottom: max(0.75rem, env(safe-area-inset-bottom));
}
</style>
