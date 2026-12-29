<script setup lang="ts">
defineProps<{
  active: boolean;
  value: string;
}>();
</script>

<template>
  <section v-if="active" :id="`preferences-${value}`" class="min-w-0">
    <slot />
  </section>
</template>
