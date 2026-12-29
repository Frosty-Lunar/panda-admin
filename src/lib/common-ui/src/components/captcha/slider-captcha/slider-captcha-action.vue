<script setup lang="ts">
import type { CSSProperties } from 'vue';

import { computed, ref, useTemplateRef } from 'vue';

import { Check, ChevronsRight } from '@panda/icons';

import { Slot } from '@panda-core/shadcn-ui';

const props = defineProps<{
  actionStyle: CSSProperties;
  isPassing: boolean;
  toLeft: boolean;
}>();

const actionRef = useTemplateRef<HTMLDivElement>('actionRef');

const left = ref('0');

const style = computed(() => {
  const { actionStyle } = props;
  return {
    ...actionStyle,
    left: left.value,
  };
});

defineExpose({
  getEl: () => {
    return actionRef.value;
  },
  getStyle: () => {
    return actionRef?.value?.style;
  },
  setLeft: (val: string) => {
    left.value = val;
  },
});
</script>

<template>
  <div
    ref="actionRef"
    :class="{
      'left-0! transition-[left] duration-300': toLeft,
      'border-transparent! bg-primary! shadow-none!': isPassing,
      'cursor-default': isPassing,
    }"
    :style="style"
    class="absolute top-0 left-0 flex-center h-full touch-none rounded-lg border border-input bg-background px-3.5 shadow-sm transition-[background-color,border-color,color] duration-150 select-none! dark:bg-accent"
    name="captcha-action"
  >
    <Slot
      :is-passing="isPassing"
      :class="isPassing ? 'text-primary-foreground' : 'text-foreground/60'"
      class="size-4"
    >
      <slot name="icon">
        <ChevronsRight v-if="!isPassing" />
        <Check v-else />
      </slot>
    </Slot>
  </div>
</template>
