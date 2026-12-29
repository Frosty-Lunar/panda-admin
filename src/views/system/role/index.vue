<script lang="ts" setup>
import type { SystemRoleApi } from '#/api/system/role';
import type {
  AppColumnDef,
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, h, ref } from 'vue';

import { useAccess } from '@panda/access';
import { Page, usePandaDrawer } from '@panda/common-ui';
import { isEmpty } from '@panda/utils';

import { ShieldCheck, SquarePen, Trash2 } from '@panda-core/icons';
import { Input, message, PandaSelect } from '@panda-core/shadcn-ui';

import {
  batchDeleteSystemRole,
  deleteSystemRole,
  querySystemRole,
} from '#/api/system/role';
import {
  actionsColumn,
  createAdvancedQuery,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  normalizeAdvancedQuery,
  selectionColumn,
  StatusBadge,
  useCrudTable,
} from '#/components/data-table';
import { ACTION_ICON, TableAction } from '#/components/table-action';
import { DICT_TYPE_CODES } from '#/constants/dict-types';
import { $t } from '#/locales';
import { ensureDictsLoaded, refreshDictData } from '#/utils/dict';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import {
  getRoleStatusOptions,
  getRoleStatusText,
  getRoleTypeText,
  ROLE_DICT_TYPES,
} from './data';
import AssignMenuForm from './modules/assign-menu-form.vue';
import RoleForm from './modules/form.vue';

const ROLE_PERMISSION_CODES = SYSTEM_PERMISSION_CODES.role;
const MENU_PERMISSION_CODES = SYSTEM_PERMISSION_CODES.menu;
const PERMISSION_CODES = SYSTEM_PERMISSION_CODES.permission;
const ROLE_DICT_TYPE = DICT_TYPE_CODES.role;

const { hasAccessByCodes } = useAccess();
const ROLE_PAGE_KEY = 'system-role';

const basicQueryFields = computed(() => [
  {
    key: 'name',
    label: $t('page.system.role.name'),
    defaultVisible: true,
  },
  {
    key: 'status',
    label: $t('page.system.role.status'),
    defaultVisible: true,
  },
]);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  { key: 'name', label: $t('page.system.role.name'), type: 'text' },
  { key: 'code', label: $t('page.system.role.code'), type: 'text' },
  { key: 'remark', label: $t('page.system.role.remark'), type: 'text' },
  {
    key: 'status',
    label: $t('page.system.role.status'),
    type: 'select',
    operators: ['eq', 'ne'],
    options: roleStatusOptions.value,
  },
  {
    key: 'createTime',
    label: $t('page.system.role.createTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

interface RoleFilter {
  advancedQuery: DataTableAdvancedQuery;
  name: string;
  /** 空字符串表示不限制状态 */
  status: string;
}

function createDefaultFilter(): RoleFilter {
  return {
    advancedQuery: createAdvancedQuery([]),
    name: '',
    status: '',
  };
}

const queryMode = ref<'advanced' | 'basic'>('basic');

const roleStatusOptions = computed(() =>
  getRoleStatusOptions().map((option) => ({
    label: option.label,
    value: String(option.value),
  })),
);

/**
 * 状态胶囊的语义色。
 *
 * 字典里 status/type 的 color_type 存的是十六进制色值，无法直接映射成语义色，
 * 所以按值与 user/menu 页保持同一套口径：启用 green、停用灰、内置角色蓝。
 */
function statusTone(status?: number): 'muted' | 'success' {
  return status === 0 ? 'success' : 'muted';
}

function roleTypeTone(type?: number): 'info' | 'muted' {
  return type === 1 ? 'info' : 'muted';
}

const [FormDrawer, formDrawerApi] = usePandaDrawer({
  connectedComponent: RoleForm,
  destroyOnClose: true,
});

const [AssignMenuDrawer, assignMenuDrawerApi] = usePandaDrawer({
  connectedComponent: AssignMenuForm,
  destroyOnClose: true,
});

let roleDictRefreshPromise: null | Promise<void> = null;

function refreshRoleDicts() {
  if (!roleDictRefreshPromise) {
    roleDictRefreshPromise = refreshDictData([...ROLE_DICT_TYPES]).finally(
      () => {
        roleDictRefreshPromise = null;
      },
    );
  }
  return roleDictRefreshPromise;
}

/** 内置角色（type=1）不能勾选、编辑或删除 */
function isBuiltinRole(record: SystemRoleApi.Role) {
  return record.type === 1;
}

// ========== 列 ==========

/** 列定义放在 computed 里，切换语言后表头随之更新 */
const columns = computed<AppColumnDef<SystemRoleApi.Role>[]>(() => [
  selectionColumn<SystemRoleApi.Role>(),
  {
    accessorKey: 'name',
    id: 'name',
    size: 160,
    meta: { title: $t('page.system.role.name') },
    header: () => $t('page.system.role.name'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'font-medium text-foreground' },
        row.original.name || '-',
      ),
  },
  {
    accessorKey: 'code',
    id: 'code',
    size: 180,
    meta: { title: $t('page.system.role.code') },
    header: () => $t('page.system.role.code'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-mono text-xs' },
        row.original.code || '-',
      ),
  },
  {
    accessorKey: 'type',
    id: 'type',
    size: 90,
    meta: {
      title: $t('page.system.role.type'),
      fieldType: 'dict',
      dictType: ROLE_DICT_TYPE.ROLE_TYPE,
    },
    header: () => $t('page.system.role.type'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: roleTypeTone(row.original.type) }, () =>
        getRoleTypeText(row.original.type),
      ),
  },
  {
    accessorKey: 'sort',
    id: 'sort',
    size: 80,
    meta: { title: $t('page.system.role.sort') },
    header: () => $t('page.system.role.sort'),
    cell: ({ row }) =>
      h('span', { class: 'tabular-nums' }, String(row.original.sort ?? 0)),
  },
  {
    accessorKey: 'status',
    id: 'status',
    size: 90,
    meta: {
      title: $t('page.system.role.status'),
      fieldType: 'status',
      dictType: ROLE_DICT_TYPE.STATUS,
    },
    header: () => $t('page.system.role.status'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: statusTone(row.original.status) }, () =>
        getRoleStatusText(row.original.status),
      ),
  },
  {
    accessorKey: 'remark',
    id: 'remark',
    size: 200,
    meta: { title: $t('page.system.role.remark') },
    header: () => $t('page.system.role.remark'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate text-muted-foreground' },
        row.original.remark || '-',
      ),
  },
  {
    accessorKey: 'createTime',
    id: 'createTime',
    size: 170,
    meta: {
      title: $t('page.system.role.createTime'),
      fieldType: 'date',
      dateFormat: 'dateTimeMinute',
    },
    header: () => $t('page.system.role.createTime'),
    cell: ({ row }) =>
      h('span', { class: 'tabular-nums' }, row.original.createTime || '-'),
  },
  actionsColumn<SystemRoleApi.Role>(150),
]);

// ========== 数据 ==========

const tableState = useCrudTable<
  SystemRoleApi.Role,
  RoleFilter,
  number | string
>({
  columns,
  createDefaultFilter,
  enableRowSelection: (row) => !isBuiltinRole(row.original),
  fetchPage: async ({ filter, pageNo, pageSize }) => {
    const advancedQuery =
      queryMode.value === 'advanced'
        ? normalizeAdvancedQuery(
            filter.advancedQuery,
            advancedQueryFields.value,
          )
        : undefined;
    if (queryMode.value === 'advanced' && !advancedQuery) {
      message.warning($t('common.queryConditionIncomplete'));
      return { records: [], total: 0 };
    }
    const result = await querySystemRole({
      ...(advancedQuery ? { advancedQuery } : {}),
      name: filter.name || undefined,
      status: filter.status === '' ? undefined : Number(filter.status),
      pageNo,
      pageSize,
    } as SystemRoleApi.QueryParams);
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  getSelectionId: (row) => row.id as number | string,
  getRowId: (row) => String(row.id),
  pageSize: 20,
  deleteOne: {
    confirm: () => ({
      danger: true,
      title: $t('page.system.role.deleteConfirm'),
    }),
    remove: (row) => deleteSystemRole(row.id as number | string),
    successMessage: () => $t('page.system.role.deleteSuccess'),
  },
  deleteMany: {
    confirm: () => ({
      danger: true,
      title: $t('page.system.role.deleteBatchConfirm'),
    }),
    removeMany: (ids) => batchDeleteSystemRole(ids),
    successMessage: () => $t('page.system.role.deleteSuccess'),
  },
});

const { table } = tableState;

async function onRefresh() {
  await tableState.refreshAfterChange();
}

async function handleCreate() {
  await refreshRoleDicts();
  formDrawerApi.setData(null).open();
}

async function handleEdit(row: SystemRoleApi.Role) {
  if (isBuiltinRole(row)) return;
  await refreshRoleDicts();
  formDrawerApi.setData({ id: row.id }).open();
}

function handleAssign(row: SystemRoleApi.Role) {
  assignMenuDrawerApi.setData(row).open();
}

async function handleDelete(row: SystemRoleApi.Role) {
  if (isBuiltinRole(row) || !row.id) return;
  await tableState.handleDeleteOne(row);
}

/** 行操作：图标按钮 + 权限码，内置角色隐藏编辑与删除 */
function buildRowActions(row: SystemRoleApi.Role): RowAction[] {
  return [
    {
      hidden:
        isBuiltinRole(row) ||
        !hasAccessByCodes([
          ROLE_PERMISSION_CODES.update,
          ROLE_PERMISSION_CODES.find,
        ]),
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.role.edit'),
      onClick: () => void handleEdit(row),
    },
    {
      hidden: !hasAccessByCodes([
        PERMISSION_CODES.assignRoleMenu,
        MENU_PERMISSION_CODES.query,
      ]),
      icon: ShieldCheck,
      key: 'assignMenu',
      label: $t('page.system.role.assignMenu'),
      onClick: () => handleAssign(row),
    },
    {
      danger: true,
      hidden:
        isBuiltinRole(row) || !hasAccessByCodes([ROLE_PERMISSION_CODES.delete]),
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.role.delete'),
      onClick: () => void handleDelete(row),
    },
  ];
}

void ensureDictsLoaded([...ROLE_DICT_TYPES]);
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="onRefresh" />
    <AssignMenuDrawer @success="onRefresh" />

    <DataTableView
      v-model:advanced-query="tableState.filter.advancedQuery"
      v-model:query-mode="queryMode"
      :advanced-query-fields="advancedQueryFields"
      :basic-query-fields="basicQueryFields"
      :dict-type-options="ROLE_DICT_TYPES"
      :loading="tableState.loading.value"
      :page-key="ROLE_PAGE_KEY"
      :table="table"
      :total="tableState.total.value"
      empty-text="暂无角色"
      filter-title="查询条件"
      @refresh="onRefresh"
      @reset="tableState.handleReset"
      @search="tableState.handleSearch"
    >
      <DataTableFilterField
        :label="$t('page.system.role.name')"
        query-key="name"
      >
        <Input
          v-model="tableState.filter.name"
          :placeholder="$t('page.system.role.namePlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField
        :label="$t('page.system.role.status')"
        query-key="status"
      >
        <PandaSelect
          v-model="tableState.filter.status"
          allow-clear
          clear-value=""
          :options="roleStatusOptions"
          :placeholder="$t('page.system.role.statusPlaceholder')"
        />
      </DataTableFilterField>

      <template #toolbar-actions>
        <TableAction
          :actions="[
            {
              label: $t('page.system.role.add'),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: [ROLE_PERMISSION_CODES.add],
              onClick: handleCreate,
            },
            {
              label: $t('page.system.role.batchDelete'),
              type: 'primary',
              danger: true,
              disabled: isEmpty(tableState.checkedIds.value),
              icon: ACTION_ICON.DELETE,
              auth: [ROLE_PERMISSION_CODES.batchDelete],
              onClick: tableState.handleDeleteMany,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <DataTableRowActions :actions="buildRowActions(row)" />
      </template>
    </DataTableView>
  </Page>
</template>
