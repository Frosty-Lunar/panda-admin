<script setup lang="ts">
import type { HTMLAttributes } from 'vue';

import { cn } from '@panda-core/shared/utils';

/**
 * 表格页根容器：纵向排列「筛选区 / 工具栏 / 表格卡片 / 分页」四块，
 * 间距统一 8px，与参考站一致。
 */
defineProps<{
  class?: HTMLAttributes['class'];
}>();
</script>

<template>
  <div
    :class="cn('flex h-full min-h-0 flex-col gap-2', $props.class)"
    data-table-root
  >
    <slot />
  </div>
</template>
