<script setup lang="ts">
import type { HTMLAttributes } from 'vue';

import { Badge } from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

/**
 * 状态胶囊：与参考站一致，20px 高、全圆角、12px 字号 500 字重。
 *
 * 配色对齐参考站：底色是 10% 透明度，文字用同一个色系的深色，
 * 项目里的 `--success` 偏亮、直接当文字会发荧光，所以这里写死深浅两档。
 * 外壳用 shadcn `Badge`，tone 只负责补色。
 */
const props = defineProps<{
  class?: HTMLAttributes['class'];
  tone?: 'danger' | 'default' | 'info' | 'muted' | 'success' | 'warning';
}>();

const TONES: Record<string, string> = {
  // 深绿字 + 10% 绿底
  success: 'border-transparent bg-emerald-600/10 text-emerald-700',
  // 停用/禁用：灰底灰字
  muted: 'border-transparent bg-muted text-muted-foreground',
  default: 'border-transparent bg-muted text-muted-foreground',
  // 异常/失败
  danger: 'border-transparent bg-red-600/10 text-red-700',
  // 处理中
  info: 'border-transparent bg-blue-600/10 text-blue-700',
  warning: 'border-transparent bg-amber-600/10 text-amber-700',
};
</script>

<template>
  <Badge
    variant="outline"
    :class="
      cn(
        'h-5 gap-1 px-2 text-xs leading-none font-medium whitespace-nowrap',
        TONES[props.tone ?? 'default'],
        props.class,
      )
    "
  >
    <slot name="icon" />
    <slot />
  </Badge>
</template>
