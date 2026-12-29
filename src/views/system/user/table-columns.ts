import type { SystemUserApi } from '#/api/system/user';
import type {
  TableDateFormatCode,
  TableFieldType,
  TableViewColumnConfig,
} from '#/api/system/view-template';
import type { AppColumnDef } from '#/components/data-table';

import { h } from 'vue';

import { ArrowDown, ArrowUp, ChevronsDown } from '@panda-core/icons';
import { Avatar, AvatarFallback, Button } from '@panda-core/shadcn-ui';

import {
  actionsColumn,
  selectionColumn,
  StatusBadge,
} from '#/components/data-table';
import {
  applyAffix,
  cellText,
  formatByCode,
  formatNumber,
} from '#/components/data-table/view-cell-format';
import { $t } from '#/locales';
import { getDictLabel } from '#/utils/dict';

import { USER_DICT_TYPES } from './data';

/** 列头排序：点一次升序，再点降序，第三次取消 */
export interface UserColumnSort {
  /** 当前排序方向，未排序时为 undefined */
  direction?: 'ASC' | 'DESC';
  /** 该列是否允许排序 */
  sortable?: boolean;
  /** 点击排序 */
  toggle?: () => void;
}

export interface UserColumnView {
  columns: Record<string, TableViewColumnConfig>;
}

function sortableHeader(title: string, sort?: UserColumnSort): any {
  return () => {
    if (!sort?.sortable) {
      return title;
    }
    const icons = {
      ASC: h(ArrowUp, { class: 'size-3' }),
      DESC: h(ArrowDown, { class: 'size-3' }),
    };
    const icon = sort.direction
      ? icons[sort.direction]
      : h(ChevronsDown, { class: 'size-3 opacity-40' });
    return h(
      Button,
      {
        class: 'h-7 gap-1 px-1 text-sm font-medium text-muted-foreground',
        size: 'sm',
        type: 'button',
        variant: 'ghost',
        onClick: () => sort.toggle?.(),
      },
      () => [title, icon],
    );
  };
}

/**
 * 用户管理页的列定义（TanStack Table）。
 *
 * 与参考站一致：表头文字随语言切换，所以由 `useUserColumns` 在 computed 里生成；
 * 返回 `ColumnDef[]`，勾选列在最前，操作列通过 `meta.kind='actions'` 固定到右侧。
 *
 * `sortOf` 由页面传入筛选上下文，用来给表头加服务端排序（按字段配置决定是否可点）。
 */
export function useUserColumns(
  sortOf?: (fieldKey: string) => undefined | UserColumnSort,
  view?: UserColumnView,
): AppColumnDef<SystemUserApi.User>[] {
  const columns: AppColumnDef<SystemUserApi.User>[] = [
    selectionColumn<SystemUserApi.User>(),
    {
      accessorKey: 'realName',
      id: 'realName',
      size: 220,
      meta: { title: $t('page.system.user.realName') },
      header: sortableHeader(
        $t('page.system.user.realName'),
        sortOf?.('realName'),
      ),
      cell: ({ row }) => {
        const name = row.original.realName || row.original.username || '-';
        return h('div', { class: 'flex min-w-0 items-center gap-3' }, [
          h(Avatar, { class: 'size-8 shrink-0' }, () =>
            h(
              AvatarFallback,
              {
                class:
                  'bg-primary/10 text-xs font-semibold text-primary uppercase',
              },
              () => name.slice(0, 1),
            ),
          ),
          h('div', { class: 'flex min-w-0 flex-col gap-0.5' }, [
            h(
              'span',
              { class: 'truncate text-sm font-medium text-foreground' },
              name,
            ),
            h(
              'span',
              { class: 'truncate text-xs text-muted-foreground' },
              row.original.username || '-',
            ),
          ]),
        ]);
      },
    },
    {
      accessorKey: 'username',
      id: 'username',
      size: 140,
      meta: {
        title: $t('page.system.user.username'),
        defaultVisible: false,
      },
      header: sortableHeader(
        $t('page.system.user.username'),
        sortOf?.('username'),
      ),
      cell: ({ row }) =>
        h(
          'span',
          { class: 'font-mono text-xs text-foreground' },
          row.original.username || '-',
        ),
    },
    {
      accessorKey: 'mobile',
      id: 'mobile',
      size: 140,
      meta: { title: $t('page.system.user.mobile') },
      header: sortableHeader($t('page.system.user.mobile'), sortOf?.('mobile')),
      cell: ({ row }) => h('span', {}, row.original.mobile || '-'),
    },
    {
      accessorKey: 'email',
      id: 'email',
      size: 190,
      meta: {
        title: $t('page.system.user.email'),
        defaultVisible: true,
      },
      header: sortableHeader($t('page.system.user.email'), sortOf?.('email')),
      cell: ({ row }) =>
        h('span', { class: 'truncate' }, row.original.email || '-'),
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 90,
      meta: {
        title: $t('page.system.user.status'),
        fieldType: 'status',
        dictType: USER_DICT_TYPES.COMMON_STATUS,
      },
      header: sortableHeader($t('page.system.user.status'), sortOf?.('status')),
      cell: ({ row }) => {
        const value = row.original.status;
        // 启用是 0（字典 common_status），与参考站一致用胶囊而非开关
        const enabled = value === 0;
        return h(StatusBadge, { tone: enabled ? 'success' : 'muted' }, () =>
          getDictLabel(
            USER_DICT_TYPES.COMMON_STATUS,
            value as unknown as string,
          ),
        );
      },
    },
    {
      accessorKey: 'sex',
      id: 'sex',
      size: 70,
      meta: {
        title: $t('page.system.user.sex'),
        defaultVisible: true,
        fieldType: 'dict',
        dictType: USER_DICT_TYPES.SYSTEM_USER_SEX,
      },
      header: sortableHeader($t('page.system.user.sex'), sortOf?.('sex')),
      cell: ({ row }) =>
        h(
          'span',
          {},
          getDictLabel(
            USER_DICT_TYPES.SYSTEM_USER_SEX,
            row.original.sex as unknown as string,
          ),
        ),
    },
    {
      accessorKey: 'loginIp',
      id: 'loginIp',
      size: 130,
      meta: {
        title: $t('page.system.user.loginIp'),
        defaultVisible: true,
      },
      header: sortableHeader(
        $t('page.system.user.loginIp'),
        sortOf?.('loginIp'),
      ),
      cell: ({ row }) =>
        h(
          'span',
          { class: 'truncate font-mono text-xs' },
          row.original.loginIp || '-',
        ),
    },
    {
      accessorKey: 'loginTime',
      id: 'loginTime',
      size: 170,
      meta: {
        title: $t('page.system.user.recentLogin'),
        defaultVisible: true,
        fieldType: 'date',
      },
      header: sortableHeader(
        $t('page.system.user.recentLogin'),
        sortOf?.('loginTime'),
      ),
      cell: ({ row }) =>
        h('span', {}, formatByCode(row.original.loginTime, 'dateTimeMinute')),
    },
    {
      accessorKey: 'createTime',
      id: 'createTime',
      size: 170,
      meta: {
        title: $t('page.system.user.createTime'),
        defaultVisible: true,
        fieldType: 'date',
      },
      header: sortableHeader(
        $t('page.system.user.createTime'),
        sortOf?.('createTime'),
      ),
      cell: ({ row }) =>
        h('span', {}, formatByCode(row.original.createTime, 'dateTimeMinute')),
    },
    {
      accessorKey: 'remark',
      id: 'remark',
      size: 220,
      meta: {
        title: $t('page.system.user.remark'),
        defaultVisible: true,
      },
      header: sortableHeader($t('page.system.user.remark'), sortOf?.('remark')),
      cell: ({ row }) =>
        h('span', { class: 'block truncate' }, row.original.remark || '-'),
    },
    // 行内是 28px 图标按钮，160 足够放下四个加间距
    actionsColumn<SystemUserApi.User>(160),
  ];
  return columns.map((column) =>
    applyColumnView(column, view?.columns[column.id ?? ''], sortOf),
  );
}

function applyColumnView(
  column: AppColumnDef<SystemUserApi.User>,
  config?: TableViewColumnConfig,
  sortOf?: (fieldKey: string) => undefined | UserColumnSort,
): AppColumnDef<SystemUserApi.User> {
  if (!config) {
    return column;
  }
  const hasAffix = Boolean(config.prefix || config.suffix);
  const fieldType =
    config.fieldType ??
    column.meta?.fieldType ??
    (hasAffix ? 'text' : undefined) ??
    'text';
  const dictType = config.dictType ?? column.meta?.dictType;
  const displayName = config.displayName ?? column.meta?.title;
  // 任一格式字段都可能改变单元格文本，必须重建 cell 渲染，
  // 否则只配了前后缀 / 千分位的列不会重绘。
  const hasCellOverride = Boolean(
    config.fieldType ||
    hasAffix ||
    config.dictType ||
    config.decimals !== undefined ||
    config.dateFormat ||
    config.numberGrouping ||
    config.numberScale !== undefined ||
    config.prefix ||
    config.suffix,
  );
  return {
    ...column,
    size: config.width ?? column.size,
    meta: {
      ...column.meta,
      dictType,
      fieldType,
      title: displayName,
    },
    header: sortableViewHeader(column, displayName, sortOf),
    ...(hasCellOverride
      ? {
          cell: ({ getValue }: { getValue: () => unknown }) =>
            renderViewCell(
              fieldType,
              dictType,
              getValue(),
              config,
              column.meta?.dateFormat,
            ),
        }
      : {}),
  };
}

function sortableViewHeader(
  column: AppColumnDef<SystemUserApi.User>,
  title: string | undefined,
  sortOf?: (fieldKey: string) => undefined | UserColumnSort,
) {
  const fieldKey = column.id;
  if (fieldKey) {
    return sortableHeader(title ?? '', sortOf?.(fieldKey));
  }
  return () => title ?? '';
}

function renderViewCell(
  fieldType: TableFieldType,
  dictType: string | undefined,
  value: unknown,
  config?: TableViewColumnConfig,
  declaredDateFormat?: TableDateFormatCode,
): unknown {
  if (fieldType === 'status') {
    const enabled = value === 0 || value === '0' || value === true;
    return h(StatusBadge, { tone: enabled ? 'success' : 'muted' }, () =>
      getDictLabel(dictType ?? '', value as any),
    );
  }
  if (fieldType === 'dict' || dictType) {
    return value === undefined || value === null || value === ''
      ? '-'
      : applyAffix(getDictLabel(dictType ?? '', value as any), config);
  }
  if (fieldType === 'date') {
    return applyAffix(
      formatByCode(value, config?.dateFormat ?? declaredDateFormat ?? 'date'),
      config,
    );
  }
  if (fieldType === 'number') {
    return formatNumber(value, config);
  }
  return value === undefined || value === null || value === ''
    ? '-'
    : applyAffix(cellText(value), config);
}
