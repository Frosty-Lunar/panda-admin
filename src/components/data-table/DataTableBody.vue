<script setup lang="ts" generic="TData extends RowData">
import type { RowData } from '@tanstack/vue-table';

import type { HTMLAttributes, VNodeChild } from 'vue';

import type { AppTable } from './app-table';

import type {
  TableDateFormatCode,
  TableFieldType,
  TableViewColumnConfig,
} from '#/api/system/view-template';

import { computed, h } from 'vue';

import { ArrowDown, ArrowUp, ChevronsDown } from '@panda-core/icons';
import {
  Button,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  Table as TableRoot,
  TableRow,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import { FlexRender } from '@tanstack/vue-table';

import { getDictLabel } from '#/utils/dict';

import StatusBadge from './StatusBadge.vue';
import {
  alignClass,
  applyAffix,
  formatByCode,
  formatNumber,
} from './view-cell-format';

/**
 * 表格主体：只负责渲染 TanStack 实例，不调接口。
 *
 * 视觉对齐参考站：外卡片 1px 边框 + 6px 圆角，表头 36px 高、
 * `bg-muted` 底色、14px/500 字重、灰字，行高约 41px，单元格左右 8px。
 */
const props = defineProps<{
  table: AppTable<TData>;
  loading?: boolean;
  class?: HTMLAttributes['class'];
  /** 用户页等新页面使用更轻的表格视觉，默认保持旧页面观感 */
  variant?: 'default' | 'modern';
  /** 表格滚动区域的名称，传入后可通过键盘聚焦并横向滚动 */
  ariaLabel?: string;
  /** 空态文案，未传时用默认值 */
  emptyText?: string;
  /** 当前账号保存的列显示名称、字段类型、字典和宽度 */
  columnConfig?: Record<string, TableViewColumnConfig>;
}>();

/**
 * 表格宽度：
 * - 列宽之和小于容器时，按 100% 撑满，避免右侧留空白
 * - 列宽之和大于容器时，用列宽之和，横向滚动而不是压扁各列
 * 用 CSS 的 `min-width` + `width:100%` 表达这件事，比在 JS 里量容器更稳。
 */
const tableWidth = computed(() => {
  const total = props.table
    .getVisibleLeafColumns()
    .reduce((sum, column) => sum + column.getSize(), 0);
  return `${total}px`;
});

const isModern = computed(() => props.variant === 'modern');

function configFor(columnId: string) {
  return props.columnConfig?.[columnId];
}

function renderHeader(header: {
  column: {
    id: string;
    columnDef: { header?: unknown; meta?: { title?: string } };
    getCanSort: () => boolean;
    getIsSorted: () => 'asc' | 'desc' | false;
    getToggleSortingHandler: () => (() => void) | undefined;
  };
  isPlaceholder?: boolean;
}): VNodeChild {
  if (header.isPlaceholder) return null;
  const displayName = configFor(header.column.id)?.displayName;
  if (!displayName) {
    return h(FlexRender, {
      render: header.column.columnDef.header as never,
      props: (
        header as unknown as { getContext: () => unknown }
      ).getContext() as never,
    });
  }
  if (!header.column.getCanSort()) {
    return h('span', { class: 'block truncate' }, displayName);
  }
  const sorted = header.column.getIsSorted();
  const sortIcons = { asc: ArrowUp, desc: ArrowDown } as const;
  const icon = sorted ? sortIcons[sorted] : ChevronsDown;
  return h(
    Button,
    {
      class: 'h-7 gap-1 px-1 text-sm font-medium text-muted-foreground',
      size: 'sm',
      type: 'button',
      variant: 'ghost',
      onClick: header.column.getToggleSortingHandler(),
    },
    () => [
      displayName,
      h(icon, { class: cn('size-3', !sorted && 'opacity-40') }),
    ],
  );
}

function renderCell(cell: {
  column: {
    id: string;
    columnDef: {
      cell?: unknown;
      meta?: { dateFormat?: TableDateFormatCode; fieldType?: TableFieldType };
    };
  };
  getContext: () => unknown;
  getValue: () => unknown;
}): VNodeChild {
  const config = configFor(cell.column.id);
  const dictType = config?.dictType;
  // 只要用户配了任一格式字段就走统一格式化；否则保留列自带的 cell，
  // 避免把头像、操作按钮这类自定义渲染抢走。
  const hasFormat = Boolean(
    config &&
    (config.fieldType ||
      dictType ||
      config.dateFormat ||
      config.decimals !== undefined ||
      config.numberGrouping ||
      config.numberScale !== undefined ||
      config.prefix ||
      config.suffix),
  );
  if (!hasFormat) {
    return h(FlexRender, {
      render: cell.column.columnDef.cell as never,
      props: cell.getContext() as never,
    });
  }

  // 用户没显式指定类型时回落到列声明的类型，否则只配了 dateFormat 的列不会格式化
  const fieldType =
    config?.fieldType ?? cell.column.columnDef.meta?.fieldType ?? 'text';
  const value = cell.getValue();
  if (fieldType === 'status') {
    const enabled =
      value === 0 || value === '0' || value === true || value === 'true';
    return h(StatusBadge, { tone: enabled ? 'success' : 'muted' }, () =>
      dictType ? getDictLabel(dictType, value as never) : String(value ?? '-'),
    );
  }
  if (fieldType === 'dict' || dictType) {
    return value === undefined || value === null || value === ''
      ? '-'
      : applyAffix(getDictLabel(dictType ?? '', value as never), config);
  }
  if (fieldType === 'date') {
    return applyAffix(
      formatByCode(
        value,
        config?.dateFormat ?? cell.column.columnDef.meta?.dateFormat ?? 'date',
      ),
      config,
    );
  }
  if (fieldType === 'number') {
    return formatNumber(value, config);
  }
  return value === undefined || value === null || value === ''
    ? '-'
    : applyAffix(String(value), config);
}
</script>

<template>
  <div
    :class="
      cn(
        'relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-md border border-border bg-background',
        isModern &&
          'rounded-2xl border-border/70 bg-card shadow-[0_1px_2px_rgb(15_23_42/0.03)]',
        $props.class,
      )
    "
  >
    <TableRoot
      :aria-label="ariaLabel"
      class="min-h-0 min-w-0 table-fixed border-separate border-spacing-0 text-sm"
      :style="{ '--table-min-width': tableWidth }"
    >
      <TableHeader class="sticky top-0 z-10 bg-muted [&_tr]:border-0">
        <TableRow
          v-for="headerGroup in table.getHeaderGroups()"
          :key="headerGroup.id"
          class="border-0 hover:bg-transparent"
        >
          <TableHead
            v-for="header in headerGroup.headers"
            :key="header.id"
            :style="{ width: `${header.getSize()}px` }"
            :class="
              cn(
                'h-9 border-r border-b border-border px-2 text-left align-middle text-sm font-medium text-muted-foreground last:border-r-0',
                isModern &&
                  'h-11 border-0 px-4 text-xs font-semibold tracking-wide',
                // 操作列固定在右侧，横向滚动时始终可见
                // 对齐跟着列配置走，表头与单元格保持一致
                alignClass(
                  configFor(header.column.id)?.align,
                  configFor(header.column.id)?.fieldType ??
                    header.column.columnDef.meta?.fieldType,
                ),
                header.column.columnDef.meta?.kind === 'actions' &&
                  'sticky right-0 z-20 border-l border-border/60 bg-muted',
              )
            "
          >
            <component :is="() => renderHeader(header as never)" />
          </TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        <template v-if="table.getRowModel().rows.length">
          <TableRow
            v-for="row in table.getRowModel().rows"
            :key="row.id"
            :data-state="row.getIsSelected() ? 'selected' : undefined"
            :class="
              cn(
                'group border-0 transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted',
                isModern &&
                  'hover:bg-primary/[0.025] data-[state=selected]:bg-primary/[0.06]',
              )
            "
          >
            <TableCell
              v-for="cell in row.getVisibleCells()"
              :key="cell.id"
              :class="
                cn(
                  'h-10 border-r border-b border-border px-2 text-left align-middle text-muted-foreground last:border-r-0',
                  isModern && 'h-14 border-r-0 border-b border-border/50 px-4',
                  alignClass(
                    configFor(cell.column.id)?.align,
                    configFor(cell.column.id)?.fieldType ??
                      cell.column.columnDef.meta?.fieldType,
                  ),
                  cell.column.columnDef.meta?.kind === 'actions' &&
                    'sticky right-0 z-10 border-l border-border/60 bg-card group-hover:bg-muted',
                  !isModern &&
                    cell.column.columnDef.meta?.kind === 'actions' &&
                    'bg-background group-hover:bg-muted',
                )
              "
            >
              <!-- 页面可用 `#<columnId>="{ row }"` 接管某列的渲染 -->
              <slot
                v-if="$slots[cell.column.id]"
                :name="cell.column.id"
                :row="row.original"
              />
              <component
                :is="
                  () =>
                    columnConfig
                      ? renderCell(cell as never)
                      : h(FlexRender, {
                          render: cell.column.columnDef.cell,
                          props: cell.getContext(),
                        })
                "
                v-else
              />
            </TableCell>
          </TableRow>
        </template>

        <TableEmpty v-else :colspan="table.getAllLeafColumns().length || 1">
          <Empty class="min-h-32 flex-none border-0 p-0">
            <EmptyHeader>
              <EmptyTitle class="text-sm">
                {{ emptyText ?? '暂无数据' }}
              </EmptyTitle>
              <EmptyDescription class="sr-only"> 暂无数据 </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </TableEmpty>
      </TableBody>
    </TableRoot>

    <!-- 加载中：盖在表格上但保留已加载的内容，避免闪烁 -->
    <div
      v-if="loading"
      class="pointer-events-none absolute inset-0 flex items-center justify-center bg-background/60"
    >
      <slot name="loading">
        <span class="text-sm text-muted-foreground">加载中…</span>
      </slot>
    </div>
  </div>
</template>
