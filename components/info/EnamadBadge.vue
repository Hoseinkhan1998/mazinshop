<script setup lang="ts">
import { business } from "~/config/business";
</script>

<template>
  <!-- eNAMAD requires the referrer to be sent with both the link and the image -->
  <a v-if="business.enamad.link && business.enamad.image" :href="business.enamad.link" target="_blank" rel="noopener" referrerpolicy="origin" class="inline-block rounded-input bg-white p-2">
    <img :src="business.enamad.image" alt="نماد اعتماد الکترونیکی" referrerpolicy="origin" class="h-24 w-auto" />
  </a>
</template>
