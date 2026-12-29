<script setup lang="ts" generic="TData extends RowData">
import type { RowData } from '@tanstack/vue-table';

import type { HTMLAttributes } from 'vue';

import type { AppTable } from './app-table';

import { computed } from 'vue';

import { Columns3, RefreshCw } from '@panda-core/icons';
import {
  Button,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

/**
 * 工具栏：左侧放页面动作，右侧依次是刷新、列设置。
 * 按钮统一 28×28 幽灵图标，间距 8px，整行 32px 高。
 */
const props = defineProps<{
  table: AppTable<TData>;
  class?: HTMLAttributes['class'];
  loading?: boolean;
  showColumnToggle?: boolean;
  showRefresh?: boolean;
}>();

const emit = defineEmits<{
  refresh: [];
}>();

/** 可隐藏的列 */
const hideableColumns = computed(() =>
  props.table
    .getAllColumns()
    .filter(
      (column) =>
        column.getCanHide() && column.columnDef.meta?.hideable !== false,
    ),
);

function columnLabel(column: (typeof hideableColumns.value)[number]) {
  const meta = column.columnDef.meta;
  if (meta?.title) {
    return meta.title;
  }
  const header = column.columnDef.header;
  return typeof header === 'string' ? header : column.id;
}
</script>

<template>
  <div
    :class="
      cn(
        'flex min-w-0 flex-wrap items-center justify-between gap-2',
        $props.class,
      )
    "
  >
    <div class="flex min-w-0 flex-wrap items-center gap-2">
      <slot name="actions" />
    </div>

    <div class="flex items-center gap-2">
      <slot name="tools" />

      <Button
        v-if="showRefresh !== false"
        :disabled="loading"
        aria-label="刷新"
        class="size-8 text-muted-foreground"
        size="icon"
        variant="ghost"
        @click="emit('refresh')"
      >
        <RefreshCw :class="loading && 'animate-spin'" />
      </Button>

      <DropdownMenu v-if="showColumnToggle !== false && hideableColumns.length">
        <DropdownMenuTrigger as-child>
          <Button
            aria-label="列设置"
            class="size-8 text-muted-foreground"
            size="icon"
            variant="ghost"
          >
            <Columns3 />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" class="w-44">
          <DropdownMenuLabel>显示的列</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem
            v-for="column in hideableColumns"
            :key="column.id"
            :model-value="column.getIsVisible()"
            @update:model-value="column.toggleVisibility(!!$event)"
          >
            {{ columnLabel(column) }}
          </DropdownMenuCheckboxItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </div>
</template>
