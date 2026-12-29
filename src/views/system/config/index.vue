<script lang="ts" setup>
import type { SystemConfigApi } from '#/api/system/config';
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

import { Download, Plus, SquarePen, Trash2 } from '@panda-core/icons';
import { Input, message } from '@panda-core/shadcn-ui';
import { downloadFileFromBlob } from '@panda-core/shared/utils';

import {
  batchDeleteConfigs,
  deleteConfig,
  exportConfigs,
  pageConfigs,
} from '#/api/system/config';
import {
  actionsColumn,
  createAdvancedQuery,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  indexColumn,
  normalizeAdvancedQuery,
  selectionColumn,
  StatusBadge,
  useCrudTable,
} from '#/components/data-table';
import { TableAction } from '#/components/table-action';
import { $t } from '#/locales';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import ConfigForm from './modules/config-form.vue';

const PC = SYSTEM_PERMISSION_CODES.config;
const { hasAccessByCodes } = useAccess();

interface ConfigFilter {
  advancedQuery: DataTableAdvancedQuery;
  configGroup: string;
  configKey: string;
  description: string;
}

function createDefaultFilter(): ConfigFilter {
  return {
    advancedQuery: createAdvancedQuery([]),
    configGroup: '',
    configKey: '',
    description: '',
  };
}

const queryMode = ref<'advanced' | 'basic'>('basic');

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  {
    key: 'configGroup',
    label: $t('page.system.config.configGroup'),
    type: 'text',
  },
  { key: 'configKey', label: $t('page.system.config.configKey'), type: 'text' },
  {
    key: 'configValue',
    label: $t('page.system.config.configValue'),
    type: 'text',
  },
  {
    key: 'description',
    label: $t('page.system.config.description'),
    type: 'text',
  },
  {
    key: 'updateTime',
    label: $t('page.system.config.updateTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

const canEditConfig = computed(() => hasAccessByCodes([PC.update, PC.find]));
const canDeleteConfig = computed(() => hasAccessByCodes([PC.delete]));
const basicQueryFields = computed(() => [
  {
    key: 'configGroup',
    label: $t('page.system.config.configGroup'),
  },
  {
    key: 'configKey',
    label: $t('page.system.config.configKey'),
  },
  {
    key: 'description',
    label: $t('page.system.config.description'),
  },
]);

const [FormDrawer, formDrawerApi] = usePandaDrawer({
  connectedComponent: ConfigForm,
  destroyOnClose: true,
});

const columns = computed<AppColumnDef<SystemConfigApi.Config>[]>(() => [
  selectionColumn<SystemConfigApi.Config>(),
  indexColumn<SystemConfigApi.Config>(),
  {
    accessorKey: 'configGroup',
    id: 'configGroup',
    size: 130,
    meta: { title: $t('page.system.config.configGroup') },
    header: () => $t('page.system.config.configGroup'),
    cell: ({ row }) =>
      row.original.configGroup
        ? h(StatusBadge, { tone: 'info' }, () => row.original.configGroup)
        : h('span', { class: 'text-muted-foreground' }, '-'),
  },
  {
    accessorKey: 'configKey',
    id: 'configKey',
    size: 220,
    meta: { title: $t('page.system.config.configKey') },
    header: () => $t('page.system.config.configKey'),
    cell: ({ row }) =>
      h(
        'span',
        {
          class: 'block truncate font-mono text-xs',
          title: row.original.configKey,
        },
        row.original.configKey || '-',
      ),
  },
  {
    accessorKey: 'configValue',
    id: 'configValue',
    size: 240,
    meta: { title: $t('page.system.config.configValue') },
    header: () => $t('page.system.config.configValue'),
    cell: ({ row }) =>
      h(
        'span',
        {
          class: 'block truncate',
          title: row.original.configValue,
        },
        row.original.configValue || '-',
      ),
  },
  {
    accessorKey: 'description',
    id: 'description',
    size: 240,
    meta: { title: $t('page.system.config.description') },
    header: () => $t('page.system.config.description'),
    cell: ({ row }) =>
      h(
        'span',
        {
          class: 'block truncate',
          title: row.original.description,
        },
        row.original.description || '-',
      ),
  },
  {
    accessorKey: 'updateTime',
    id: 'updateTime',
    size: 170,
    meta: {
      title: $t('page.system.config.updateTime'),
      fieldType: 'date',
      dateFormat: 'dateTimeMinute',
    },
    header: () => $t('page.system.config.updateTime'),
    cell: ({ row }) =>
      h('span', { class: 'tabular-nums' }, row.original.updateTime || '-'),
  },
  actionsColumn<SystemConfigApi.Config>(110),
]);

const tableState = useCrudTable<
  SystemConfigApi.Config,
  ConfigFilter,
  SystemConfigApi.Id
>({
  columns,
  createDefaultFilter,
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
    const { advancedQuery: _draft, ...basic } = filter;
    const result = await pageConfigs({
      ...basic,
      ...(advancedQuery ? { advancedQuery } : {}),
      pageNo,
      pageSize,
    });
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  getSelectionId: (row) => row.configId as SystemConfigApi.Id,
  // 行主键是 configId，勾选状态靠它跨刷新保持
  getRowId: (row) => String(row.configId),
  pageSize: 20,
  deleteOne: {
    confirm: () => ({
      danger: true,
      title: $t('page.system.config.deleteConfirm'),
    }),
    remove: (row) => deleteConfig(row.configId as SystemConfigApi.Id),
    successMessage: () => $t('page.system.config.deleteSuccess'),
  },
  deleteMany: {
    confirm: () => ({
      danger: true,
      title: $t('page.system.config.deleteBatchConfirm'),
    }),
    emptyWarning: () => $t('page.system.config.selectWarning'),
    removeMany: (ids) => batchDeleteConfigs(ids),
    successMessage: () => $t('page.system.config.deleteSuccess'),
  },
});

const { table } = tableState;

function openForm(row?: SystemConfigApi.Config) {
  formDrawerApi.setData(row ?? null).open();
}

async function handleFormSuccess() {
  await tableState.refreshAfterChange();
}

async function handleDelete(row: SystemConfigApi.Config) {
  if (row.configId === undefined) return;
  await tableState.handleDeleteOne(row);
}

async function handleExport() {
  const blob = await exportConfigs({ ...tableState.filter });
  downloadFileFromBlob({ fileName: '系统配置.xlsx', source: blob });
  message.success($t('page.system.config.exportSuccess'));
}

/** 行操作：与参考站一致，编辑/删除都用图标按钮 */
function buildRowActions(row: SystemConfigApi.Config): RowAction[] {
  return [
    {
      hidden: !canEditConfig.value,
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.config.edit'),
      onClick: () => openForm(row),
    },
    {
      danger: true,
      hidden: !canDeleteConfig.value,
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.config.delete'),
      onClick: () => void handleDelete(row),
    },
  ];
}
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="handleFormSuccess" />

    <DataTableView
      v-model:advanced-query="tableState.filter.advancedQuery"
      v-model:query-mode="queryMode"
      :advanced-query-fields="advancedQueryFields"
      :basic-query-fields="basicQueryFields"
      :loading="tableState.loading.value"
      page-key="system-config"
      :table="table"
      :total="tableState.total.value"
      empty-text="暂无配置"
      @refresh="tableState.refreshAfterChange"
      @reset="tableState.handleReset"
      @search="tableState.handleSearch"
    >
      <DataTableFilterField
        :label="$t('page.system.config.configGroup')"
        query-key="configGroup"
      >
        <Input
          v-model="tableState.filter.configGroup"
          :placeholder="$t('page.system.config.configGroupPlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField
        :label="$t('page.system.config.configKey')"
        query-key="configKey"
      >
        <Input
          v-model="tableState.filter.configKey"
          :placeholder="$t('page.system.config.configKeyPlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField
        :label="$t('page.system.config.description')"
        query-key="description"
      >
        <Input
          v-model="tableState.filter.description"
          :placeholder="$t('page.system.config.descriptionPlaceholder')"
        />
      </DataTableFilterField>

      <template #toolbar-actions>
        <TableAction
          :actions="[
            {
              label: $t('page.system.config.add'),
              type: 'primary',
              icon: Plus,
              auth: [PC.add],
              onClick: () => openForm(),
            },
            {
              label: $t('page.system.config.batchDelete'),
              type: 'primary',
              danger: true,
              disabled: isEmpty(tableState.checkedIds.value),
              icon: Trash2,
              auth: [PC.batchDelete],
              onClick: tableState.handleDeleteMany,
            },
            {
              label: $t('page.system.config.export'),
              type: 'text',
              icon: Download,
              auth: [PC.export],
              onClick: handleExport,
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
