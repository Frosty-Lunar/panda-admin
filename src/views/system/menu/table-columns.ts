import type { SystemMenuApi } from '#/api/system/menu';
import type { AppColumnDef } from '#/components/data-table';

import { h } from 'vue';

import { ChevronRight } from '@panda-core/icons';
import { Badge } from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import { actionsColumn, StatusBadge } from '#/components/data-table';

import {
  getMenuDisplayName,
  getMenuTypeText,
  MENU_TYPE_BUTTON,
  MENU_TYPE_DIR,
} from './data';

/** 菜单类型对应的胶囊色，和字典色系保持一套 */
function typeTone(type?: number): 'info' | 'muted' | 'success' {
  if (type === MENU_TYPE_DIR) return 'info';
  if (type === MENU_TYPE_BUTTON) return 'success';
  return 'muted';
}

/**
 * 菜单管理页的列定义（TanStack Table）。
 *
 * 与参考站一致：名称列带展开箭头，类型/状态用胶囊标签，
 * 操作列固定在右侧。列宽按参考站比例。
 */
export function useMenuColumns(): AppColumnDef<SystemMenuApi.SystemMenu>[] {
  return [
    {
      id: 'name',
      accessorFn: (row) => getMenuDisplayName(row),
      size: 260,
      enableHiding: false,
      meta: { title: '菜单名称' },
      header: () => '菜单名称',
      cell: ({ row }) => {
        const canExpand = row.getCanExpand();
        return h('div', { class: 'flex items-center gap-1.5' }, [
          canExpand
            ? h(
                'button',
                {
                  class: cn(
                    'flex-center size-5 shrink-0 rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground',
                    row.getIsExpanded() && 'text-foreground',
                  ),
                  type: 'button',
                  'aria-label': row.getIsExpanded() ? '收起' : '展开',
                  onClick: () => row.toggleExpanded(),
                },
                [
                  h(ChevronRight, {
                    class: cn(
                      'size-3.5 transition-transform',
                      row.getIsExpanded() && 'rotate-90',
                    ),
                  }),
                ],
              )
            : h('span', { class: 'size-5 shrink-0' }),
          h(
            'span',
            {
              class: cn(
                'truncate',
                row.depth === 0
                  ? 'font-medium text-foreground'
                  : 'text-muted-foreground',
              ),
            },
            getMenuDisplayName(row.original) || '-',
          ),
        ]);
      },
    },
    {
      accessorKey: 'path',
      id: 'path',
      size: 170,
      meta: { title: '路由路径' },
      header: () => '路由路径',
      cell: ({ getValue }) =>
        h(
          'span',
          { class: 'truncate font-mono text-xs text-muted-foreground' },
          getValue<string>() ?? '-',
        ),
    },
    {
      accessorKey: 'component',
      id: 'component',
      size: 200,
      meta: { title: '组件路径' },
      header: () => '组件路径',
      cell: ({ getValue }) =>
        h(
          'span',
          { class: 'truncate font-mono text-xs text-muted-foreground' },
          getValue<string>() || '-',
        ),
    },
    {
      accessorKey: 'type',
      id: 'type',
      size: 100,
      meta: { title: '菜单类型' },
      header: () => '菜单类型',
      cell: ({ getValue }) => {
        const type = getValue() as number | undefined;
        return h(StatusBadge, { tone: typeTone(type) }, () =>
          getMenuTypeText(type),
        );
      },
    },
    {
      id: 'badge',
      size: 110,
      meta: { title: '徽标 / 排序' },
      header: () => '徽标 / 排序',
      cell: ({ row }) => {
        const { badge, sort } = row.original;
        return h('div', { class: 'flex items-center gap-2' }, [
          badge
            ? h(
                Badge,
                { variant: 'secondary', class: 'h-5 px-1.5 text-xs' },
                () => badge,
              )
            : h('span', { class: 'text-xs text-muted-foreground' }, '-'),
          h(
            'span',
            { class: 'text-xs tabular-nums text-muted-foreground' },
            String(sort ?? 0),
          ),
        ]);
      },
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 90,
      meta: { title: '状态' },
      header: () => '状态',
      cell: ({ getValue }) => {
        const enabled = getValue() === 0;
        return h(StatusBadge, { tone: enabled ? 'success' : 'muted' }, () =>
          enabled ? '启用' : '停用',
        );
      },
    },
    {
      accessorKey: 'visible',
      id: 'visible',
      size: 90,
      meta: { title: '显示' },
      header: () => '显示',
      cell: ({ getValue }) =>
        h(StatusBadge, { tone: getValue() ? 'info' : 'muted' }, () =>
          getValue() ? '显示' : '隐藏',
        ),
    },
    actionsColumn<SystemMenuApi.SystemMenu>(150),
  ];
}
