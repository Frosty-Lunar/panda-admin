<script lang="ts" setup>
import type { SystemStorageConfigApi } from '#/api/system/ossConfig';
import type {
  AppColumnDef,
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, h, reactive, ref } from 'vue';

import { useAccess } from '@panda/access';
import { Page, usePandaDrawer } from '@panda/common-ui';

import {
  CircleCheckBig,
  Play,
  PlugZap,
  Plus,
  PowerOff,
  SquarePen,
  Trash2,
} from '@panda-core/icons';
import {
  Button,
  Input,
  message,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@panda-core/shadcn-ui';

import {
  activateStorageConfig,
  checkAllStorageConfigs,
  checkStorageConfig,
  deleteStorageConfig,
  pageStorageConfigs,
  updateStorageConfigStatus,
} from '#/api/system/ossConfig';
import {
  createAdvancedQuery,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  normalizeAdvancedQuery,
  StatusBadge,
  useServerDataTable,
} from '#/components/data-table';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import { getHealthStatusText, getStatusText, getStorageTypeText } from './data';
import OssConfigForm from './modules/form.vue';

const PC = SYSTEM_PERMISSION_CODES.ossConfig;
const { hasAccessByCodes } = useAccess();

interface OssConfigFilter {
  advancedQuery: DataTableAdvancedQuery;
  name: string;
}

function createDefaultFilter(): OssConfigFilter {
  return { advancedQuery: createAdvancedQuery([]), name: '' };
}

const filter = reactive<OssConfigFilter>(createDefaultFilter());
const queryMode = ref<'advanced' | 'basic'>('basic');
const OSS_PAGE_KEY = 'system-oss-config';

const basicQueryFields = computed(() => [
  {
    key: 'name',
    label: $t('page.system.ossConfig.name'),
    defaultVisible: true,
  },
]);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  { key: 'name', label: $t('page.system.ossConfig.name'), type: 'text' },
  {
    key: 'storageType',
    label: $t('page.system.ossConfig.storageType'),
    type: 'text',
  },
  {
    key: 'endpoint',
    label: $t('page.system.ossConfig.endpoint'),
    type: 'text',
  },
  {
    key: 'bucketName',
    label: $t('page.system.ossConfig.bucketName'),
    type: 'text',
  },
  {
    key: 'status',
    label: $t('page.system.ossConfig.status'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
  {
    key: 'healthStatus',
    label: $t('page.system.ossConfig.healthStatus'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
  {
    key: 'lastCheckTime',
    label: $t('page.system.ossConfig.lastCheckTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

const checkAllLoading = ref(false);

const [FormDrawer, formDrawerApi] = usePandaDrawer({
  connectedComponent: OssConfigForm,
  destroyOnClose: true,
});

function onRefresh() {
  void tableState.refresh();
}

/** 点「搜索」：用当前查询条件重新查询 */
async function handleSearch() {
  await tableState.updateSearchParams({});
}

/** 清空查询条件并查询 */
async function handleReset() {
  Object.assign(filter, createDefaultFilter());
  await tableState.reset();
}

/* ========== 行操作 ========== */

function handleCreate() {
  formDrawerApi.setData(null).open();
}

function handleEdit(row: SystemStorageConfigApi.StorageConfig) {
  if (!row.id) return;
  formDrawerApi.setData({ id: row.id }).open();
}

async function handleDelete(row: SystemStorageConfigApi.StorageConfig) {
  if (!row.id || row.active) return;
  const ok = await confirm({
    danger: true,
    description: $t('page.system.ossConfig.deleteConfirm'),
    title: $t('page.system.ossConfig.delete'),
  });
  if (!ok) return;
  await deleteStorageConfig(row.id);
  message.success($t('page.system.ossConfig.deleteSuccess'));
  onRefresh();
}

async function handleUpdateStatus(
  row: SystemStorageConfigApi.StorageConfig,
  status: SystemStorageConfigApi.StorageStatus,
) {
  if (!row.id) return;
  if (row.active && status === 1) {
    // 活动存储不允许停用(单活动不变量),行数据过期时提示并刷新
    message.info($t('page.system.ossConfig.activeCannotDisable'));
    onRefresh();
    return;
  }
  const ok = await confirm({
    description:
      status === 1
        ? $t('page.system.ossConfig.disableConfirm')
        : $t('page.system.ossConfig.enableConfirm'),
    title:
      status === 1
        ? $t('page.system.ossConfig.disable')
        : $t('page.system.ossConfig.enable'),
  });
  if (!ok) return;
  await updateStorageConfigStatus(row.id, status);
  message.success($t('page.system.ossConfig.statusUpdateSuccess'));
  onRefresh();
}

async function handleActivate(row: SystemStorageConfigApi.StorageConfig) {
  if (!row.id) return;
  if (row.active) {
    // 行数据可能已过期(其他端已切换),提示并刷新以同步真实状态
    message.info($t('page.system.ossConfig.alreadyActive'));
    onRefresh();
    return;
  }
  if (row.status !== 0) return;
  const ok = await confirm({
    description: $t('page.system.ossConfig.activateConfirm'),
    title: $t('page.system.ossConfig.activate'),
  });
  if (!ok) return;
  await activateStorageConfig(row.id);
  message.success($t('page.system.ossConfig.activateSuccess'));
  onRefresh();
}

async function handleCheck(row: SystemStorageConfigApi.StorageConfig) {
  if (!row.id) return;
  const ok = await confirm({
    description: $t('page.system.ossConfig.checkConfirm'),
    title: $t('page.system.ossConfig.check'),
  });
  if (!ok) return;
  await checkStorageConfig(row.id);
  message.success($t('page.system.ossConfig.checkSuccess'));
  onRefresh();
}

async function handleCheckAll() {
  checkAllLoading.value = true;
  try {
    await checkAllStorageConfigs();
    message.success($t('page.system.ossConfig.checkAllSuccess'));
    onRefresh();
  } finally {
    checkAllLoading.value = false;
  }
}

/* ========== 列定义 ========== */

function healthStatusTone(status?: number) {
  if (status === 1) {
    return 'success' as const;
  }
  if (status === 2) {
    return 'danger' as const;
  }
  return 'muted' as const;
}

const columns = computed<AppColumnDef<SystemStorageConfigApi.StorageConfig>[]>(
  () => [
    {
      accessorKey: 'name',
      id: 'name',
      size: 170,
      enableSorting: false,
      meta: { title: $t('page.system.ossConfig.name') },
      header: () => $t('page.system.ossConfig.name'),
      cell: ({ row }: any) =>
        h(
          'span',
          { class: 'truncate font-medium text-foreground' },
          row.original.name || '-',
        ),
    },
    {
      accessorKey: 'storageType',
      id: 'storageType',
      size: 150,
      enableSorting: false,
      meta: { title: $t('page.system.ossConfig.storageType') },
      header: () => $t('page.system.ossConfig.storageType'),
      cell: ({ row }: any) =>
        h(
          StatusBadge,
          {
            tone:
              row.original.storageType === 'LOCAL_FILESYSTEM'
                ? 'info'
                : 'muted',
          },
          () => getStorageTypeText(row.original.storageType),
        ),
    },
    {
      accessorKey: 'active',
      id: 'active',
      size: 100,
      enableSorting: false,
      meta: { title: $t('page.system.ossConfig.active') },
      header: () => $t('page.system.ossConfig.active'),
      cell: ({ row }: any) =>
        h(
          StatusBadge,
          { tone: row.original.active ? 'success' : 'muted' },
          () =>
            row.original.active
              ? $t('page.system.ossConfig.yes')
              : $t('page.system.ossConfig.no'),
        ),
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 100,
      enableSorting: false,
      meta: { title: $t('page.system.ossConfig.status') },
      header: () => $t('page.system.ossConfig.status'),
      cell: ({ row }: any) =>
        h(
          StatusBadge,
          { tone: row.original.status === 0 ? 'success' : 'muted' },
          () => getStatusText(row.original.status),
        ),
    },
    {
      accessorKey: 'healthStatus',
      id: 'healthStatus',
      size: 120,
      enableSorting: false,
      meta: { title: $t('page.system.ossConfig.healthStatus') },
      header: () => $t('page.system.ossConfig.healthStatus'),
      cell: ({ row }: any) => {
        const status = row.original.healthStatus;
        const tone = healthStatusTone(status);
        return h(StatusBadge, { tone }, () => getHealthStatusText(status));
      },
    },
    {
      accessorKey: 'lastCheckTime',
      id: 'lastCheckTime',
      size: 170,
      enableSorting: false,
      meta: { title: $t('page.system.ossConfig.lastCheckTime') },
      header: () => $t('page.system.ossConfig.lastCheckTime'),
      cell: ({ row }: any) =>
        h(
          'span',
          { class: 'truncate text-muted-foreground tabular-nums' },
          row.original.lastCheckTime ?? '-',
        ),
    },
    {
      accessorKey: 'lastErrorMessage',
      id: 'lastErrorMessage',
      size: 220,
      enableSorting: false,
      meta: { title: $t('page.system.ossConfig.lastErrorMessage') },
      header: () => $t('page.system.ossConfig.lastErrorMessage'),
      cell: ({ row }: any) => {
        const text = row.original.lastErrorMessage;
        if (!text) {
          return h('span', { class: 'text-muted-foreground' }, '-');
        }
        // 长错误信息截断展示，完整内容放进 Tooltip。
        // reka 的 TooltipRoot 强制依赖 Provider 上下文（无 fallback，缺了会抛错），必须自己包一层。
        return h(TooltipProvider, { delayDuration: 200 }, () =>
          h(Tooltip, {}, () => [
            h(TooltipTrigger, { asChild: true }, () =>
              h(
                'span',
                {
                  class:
                    'inline-block max-w-[220px] truncate align-bottom text-muted-foreground',
                },
                text,
              ),
            ),
            h(TooltipContent, { class: 'max-w-80 break-all' }, () => text),
          ]),
        );
      },
    },
    {
      id: 'actions',
      size: 130,
      enableHiding: false,
      enableSorting: false,
      meta: { kind: 'actions', hideable: false, title: '操作' },
      header: () => h('div', { class: 'text-center' }, '操作'),
      cell: () => null,
    },
  ],
);

const tableState = useServerDataTable<SystemStorageConfigApi.StorageConfig>({
  columns,
  fetchPage: async ({ pageNo, pageSize }) => {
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
    const result = await pageStorageConfigs({
      ...(advancedQuery ? { advancedQuery } : {}),
      name: filter.name || undefined,
      pageNo,
      pageSize,
    } as Parameters<typeof pageStorageConfigs>[0]);
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  pageSize: 20,
});

const { table } = tableState;

/* ========== 行操作 ========== */

/** 行操作：编辑直接展示，启停/激活/检测/删除收进「更多」；确认框在各 handler 里弹 */
function buildRowActions(
  row: SystemStorageConfigApi.StorageConfig,
): RowAction[] {
  return [
    {
      hidden: !hasAccessByCodes([PC.update, PC.find]),
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.ossConfig.edit'),
      onClick: () => handleEdit(row),
    },
    {
      hidden:
        !hasAccessByCodes([PC.updateStatus]) || row.status !== 0 || row.active,
      icon: PowerOff,
      key: 'disable',
      label: $t('page.system.ossConfig.disable'),
      overflow: true,
      onClick: () => void handleUpdateStatus(row, 1),
    },
    {
      hidden: !hasAccessByCodes([PC.updateStatus]) || row.status !== 1,
      icon: Play,
      key: 'enable',
      label: $t('page.system.ossConfig.enable'),
      overflow: true,
      onClick: () => void handleUpdateStatus(row, 0),
    },
    {
      hidden:
        !hasAccessByCodes([PC.activate]) || row.status !== 0 || row.active,
      icon: CircleCheckBig,
      key: 'activate',
      label: $t('page.system.ossConfig.activate'),
      overflow: true,
      onClick: () => void handleActivate(row),
    },
    {
      hidden: !hasAccessByCodes([PC.check]),
      icon: PlugZap,
      key: 'check',
      label: $t('page.system.ossConfig.check'),
      overflow: true,
      onClick: () => void handleCheck(row),
    },
    {
      danger: true,
      hidden: !hasAccessByCodes([PC.delete]) || row.active,
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.ossConfig.delete'),
      overflow: true,
      separator: true,
      onClick: () => void handleDelete(row),
    },
  ];
}

async function handleCheckAllWithConfirm() {
  const ok = await confirm({
    description: $t('page.system.ossConfig.checkAllConfirm'),
    title: $t('page.system.ossConfig.checkAll'),
  });
  if (ok) {
    await handleCheckAll();
  }
}
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="onRefresh" />

    <DataTableView
      v-model:advanced-query="filter.advancedQuery"
      v-model:query-mode="queryMode"
      :advanced-query-fields="advancedQueryFields"
      :basic-query-fields="basicQueryFields"
      :loading="tableState.loading.value"
      :page-key="OSS_PAGE_KEY"
      :table="table"
      :total="tableState.total.value"
      empty-text="暂无存储配置"
      @refresh="onRefresh"
      @reset="handleReset"
      @search="handleSearch"
    >
      <DataTableFilterField :label="$t('page.system.ossConfig.name')">
        <Input
          v-model="filter.name"
          :placeholder="$t('page.system.ossConfig.namePlaceholder')"
        />
      </DataTableFilterField>

      <template #toolbar-actions>
        <Button
          v-if="hasAccessByCodes([PC.check])"
          :disabled="checkAllLoading"
          size="sm"
          type="button"
          variant="outline"
          @click="handleCheckAllWithConfirm"
        >
          <PlugZap class="size-4" />
          {{ $t('page.system.ossConfig.checkAll') }}
        </Button>
        <Button
          v-if="hasAccessByCodes([PC.add])"
          size="sm"
          type="button"
          @click="handleCreate"
        >
          <Plus class="size-4" />
          {{ $t('page.system.ossConfig.add') }}
        </Button>
      </template>
      <template #actions="{ row }">
        <DataTableRowActions :actions="buildRowActions(row)" />
      </template>
    </DataTableView>
  </Page>
</template>
