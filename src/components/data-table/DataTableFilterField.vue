<script setup lang="ts">
import type { HTMLAttributes } from 'vue';

import { computed, inject } from 'vue';

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import { DATA_TABLE_FILTER_CONTEXT } from './DataTableFilterContext';

/**
 * 查询字段使用 shadcn-vue Form 组合。
 *
 * 标签与控件始终保持同一行：筛选标签都是 2–5 个字的短词，折到上方只会
 * 让筛区块凭空长高一倍。标签不换行，宽度交给内容，控件吃掉剩余宽度。
 */
defineOptions({ inheritAttrs: false });

const props = defineProps<{
  label?: string;
  class?: HTMLAttributes['class'];
  /** 配置后由 DataTableView 的筛选视图控制显隐 */
  queryKey?: string;
}>();

const filterContext = inject(DATA_TABLE_FILTER_CONTEXT, null);
const visible = computed(
  () =>
    !props.queryKey ||
    filterContext?.queryVisibility.value[props.queryKey] !== false,
);
</script>

<template>
  <FormField v-if="visible" :name="props.queryKey ?? props.label ?? ''">
    <FormItem
      :class="
        cn(
          'grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2',
          props.class,
        )
      "
      v-bind="$attrs"
      data-data-table-filter-field
    >
      <FormLabel
        v-if="props.label"
        class="min-w-0 shrink-0 whitespace-nowrap leading-5"
      >
        {{ props.label }}
      </FormLabel>
      <FormControl data-filter-field-control>
        <slot />
      </FormControl>
    </FormItem>
  </FormField>
</template>
