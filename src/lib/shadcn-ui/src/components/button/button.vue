<script setup lang="ts">
import type { PandaButtonProps } from './button';

import { computed } from 'vue';

import { LoaderCircle } from '@panda-core/icons';
import { cn } from '@panda-core/shared/utils';

import { Primitive } from 'reka-ui';

import { buttonVariants } from '../../ui';

const props = withDefaults(defineProps<Props>(), {
  as: 'button',
  class: '',
  disabled: false,
  loading: false,
  size: 'default',
  variant: 'default',
});

/**
 * Panda 主题私有变体：上游 buttonVariants 不含 heavy / icon，
 * 这里在渲染前映射成上游变体 + 补充类名，保持调用方写法不变。
 */
const PANDA_VARIANT_CLASS: Record<string, string> = {
  heavy: 'hover:bg-heavy hover:text-heavy-foreground',
  icon: 'text-foreground/80 hover:bg-accent hover:text-accent-foreground',
};

interface Props extends PandaButtonProps {}

const isDisabled = computed(() => {
  return props.disabled || props.loading;
});

const upstreamVariant = computed(() => {
  return props.variant === 'heavy' || props.variant === 'icon'
    ? 'ghost'
    : props.variant;
});

const variantClass = computed(() => {
  return props.variant ? (PANDA_VARIANT_CLASS[props.variant] ?? '') : '';
});
</script>

<template>
  <Primitive
    :as="as"
    :as-child="asChild"
    :class="cn(buttonVariants({ variant: upstreamVariant, size }), variantClass, props.class)"
    :disabled="isDisabled"
  >
    <LoaderCircle
      v-if="loading"
      class="text-md mr-2 size-4 shrink-0 animate-spin"
    />
    <slot />
  </Primitive>
</template>
