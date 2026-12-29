import type { RowData } from '@tanstack/vue-table';

import type { AppColumnDef } from './app-table';

import { h } from 'vue';

import { Button, Checkbox } from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

/**
 * 列工厂。
 *
 * TanStack 的列定义是纯数据，页面把业务列和这些工厂列组合即可。
 * 操作列通过 `meta.kind = 'actions'` 声明，渲染组件据此右固定。
 */

/** 勾选列：表头是三态复选框，行是单行复选框 */
export function selectionColumn<T extends RowData>(): AppColumnDef<T> {
  return {
    id: 'select',
    size: 40,
    enableHiding: false,
    enableSorting: false,
    meta: { kind: 'selection', hideable: false, title: '' },
    header: ({ table }) =>
      h(Checkbox, {
        'aria-label': '全选',
        checked:
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() ? 'indeterminate' : false),
        'onUpdate:modelValue': (value: 'indeterminate' | boolean) =>
          table.toggleAllPageRowsSelected(!!value),
      }),
    cell: ({ row }) =>
      h(Checkbox, {
        'aria-label': '选择本行',
        checked: row.getIsSelected(),
        disabled: !row.getCanSelect(),
        'onUpdate:modelValue': (value: 'indeterminate' | boolean) =>
          row.toggleSelected(!!value),
      }),
  };
}

/** 序号列：显示跨页连续的序号 */
export function indexColumn<T extends RowData>(): AppColumnDef<T> {
  return {
    id: 'index',
    size: 60,
    enableHiding: false,
    enableSorting: false,
    meta: { kind: 'default', hideable: false, title: '序号' },
    header: () => '序号',
    cell: ({ row, table }) => {
      const { pageIndex, pageSize } = table.atoms.pagination.get();
      return h(
        'span',
        { class: 'text-muted-foreground tabular-nums' },
        String(pageIndex * pageSize + row.index + 1),
      );
    },
  };
}

/** 操作列：固定在右侧，内容由页面用插槽提供 */
export function actionsColumn<T extends RowData>(size = 180): AppColumnDef<T> {
  return {
    id: 'actions',
    size,
    enableHiding: false,
    enableSorting: false,
    meta: { kind: 'actions', hideable: false, title: '操作' },
    header: '操作',
    cell: () => null,
  };
}

/** 文本列，最常用；`accessorKey` 为行数据字段名 */
export function textColumn<T extends RowData>(
  accessorKey: keyof T & string,
  header: string,
  options: {
    size?: number;
    className?: string;
    sorting?: boolean;
  } = {},
): AppColumnDef<T> {
  const { className, size = 160, sorting = false } = options;
  return {
    accessorKey,
    size,
    enableSorting: sorting,
    header,
    cell: ({ getValue }) =>
      h(
        'span',
        { class: cn('truncate', className) },
        getValue<string>() ?? '-',
      ),
  };
}

/** 行操作按钮：幽灵样式 + 图标，尺寸与参考站一致（28×28） */
export function tableRowButtonClass() {
  return 'size-7 p-0 text-muted-foreground hover:text-foreground';
}

export { Button };
