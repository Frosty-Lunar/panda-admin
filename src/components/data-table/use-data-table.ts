import type { RowData } from '@tanstack/vue-table';

import type { UseDataTableCoreOptions } from './use-data-table-core';

import { computed } from 'vue';

import { useDataTableCore } from './use-data-table-core';

export interface UseDataTableOptions<T extends RowData> extends Omit<
  UseDataTableCoreOptions<T>,
  'columns'
> {
  /** 列定义 */
  columns: UseDataTableCoreOptions<T>['columns'];
  /**
   * 分页方式：
   * - `none` 不分页（默认）
   * - `client` 由浏览器分页
   */
  paginationMode?: 'client' | 'none';
}

/**
 * 本地数据表格：数据一次性加载到浏览器，可选前端分页。
 * 用于角色数据权限、消息场景这类数据量小的列表。
 */
export function useDataTable<T extends RowData>(
  options: UseDataTableOptions<T>,
) {
  const { paginationMode = 'none' } = options;

  const core = useDataTableCore<T>(options);
  const { table } = core;

  /** 当前页要渲染的行 */
  const rows = computed(() =>
    paginationMode === 'client'
      ? table.getPaginatedRowModel().rows
      : table.getRowModel().rows,
  );

  /** 数据总条数（前端分页时即行数） */
  const rowCount = computed(() => table.getRowModel().rows.length);

  return {
    ...core,
    rowCount,
    rows,
  };
}
