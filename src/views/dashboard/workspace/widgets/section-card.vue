<script lang="ts" setup>
import { PandaIcon } from '@panda/common-ui';

defineProps<{
  icon: string;
  title: string;
}>();
</script>

<template>
  <section class="overflow-hidden rounded-lg border border-border/70 bg-card">
    <header class="flex items-center gap-1.5 px-3 pb-0.5 pt-2.5">
      <PandaIcon
        :icon="icon"
        class="size-3.5 shrink-0 text-muted-foreground/60"
      />
      <h2
        class="min-w-0 flex-1 truncate text-[11px] font-semibold tracking-[0.06em] text-muted-foreground"
      >
        {{ title }}
      </h2>
      <slot name="actions" />
    </header>
    <div class="px-3 py-2">
      <slot />
    </div>
  </section>
</template>
