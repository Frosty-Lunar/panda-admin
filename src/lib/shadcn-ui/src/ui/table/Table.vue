<script setup lang="ts">
import type { HTMLAttributes } from 'vue';

import { cn } from 'cn';

const props = defineProps<{
  class?: HTMLAttributes['class'];
  ariaLabel?: string;
}>();
</script>

<template>
  <div
    data-slot="table-container"
    class="relative flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-auto"
    :aria-label="props.ariaLabel"
    :role="props.ariaLabel ? 'region' : undefined"
    style="min-width: 0"
    :tabindex="props.ariaLabel ? 0 : undefined"
  >
    <table
      data-slot="table"
      :class="cn('w-full caption-bottom text-sm', props.class)"
      style="min-width: var(--table-min-width, 0)"
    >
      <slot />
    </table>
  </div>
</template>
