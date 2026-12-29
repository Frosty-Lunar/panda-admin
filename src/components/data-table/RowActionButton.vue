<script setup lang="ts">
import type { HTMLAttributes } from 'vue';

import { Button } from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

/**
 * 表格行内图标按钮：28×28、幽灵样式、图标 14px。
 *
 * 与参考站一致：默认 muted 灰，悬停变深；`danger` 用于删除等危险操作。
 * 纯图标按钮必须给 `label`，它同时用于读屏和原生 title 提示。
 */
const props = defineProps<{
  label: string;
  class?: HTMLAttributes['class'];
  danger?: boolean;
  disabled?: boolean;
  /** 下拉菜单的触发按钮需要 aria-expanded 等属性 */
  active?: boolean;
}>();

const emit = defineEmits<{
  click: [event: MouseEvent];
}>();
</script>

<template>
  <Button
    :aria-label="props.label"
    :aria-pressed="props.active ? 'true' : undefined"
    :class="
      cn(
        'size-7 shrink-0 text-muted-foreground [&_svg]:size-3.5',
        props.danger && 'hover:bg-destructive/10 hover:text-destructive',
        props.active && 'bg-accent text-foreground',
        props.class,
      )
    "
    :disabled="props.disabled"
    :title="props.label"
    size="icon-xs"
    type="button"
    variant="ghost"
    @click="emit('click', $event)"
  >
    <slot />
  </Button>
</template>
