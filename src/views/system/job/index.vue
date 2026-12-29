<script lang="ts" setup>
import type { SystemJobApi } from '#/api/system/job';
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
  InspectionPanel,
  Pause,
  Play,
  Plus,
  RotateCw,
  SquarePen,
  Trash2,
} from '@panda-core/icons';
import { Input, message } from '@panda-core/shadcn-ui';

import {
  deleteSystemJob,
  pageSystemJobs,
  pauseSystemJob,
  resumeSystemJob,
  runSystemJob,
} from '#/api/system/job';
import {
  actionsColumn,
  createAdvancedQuery,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  indexColumn,
  normalizeAdvancedQuery,
  StatusBadge,
  useServerDataTable,
} from '#/components/data-table';
import { TableAction } from '#/components/table-action';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import { getConcurrentText, getStatusText } from './data';
import JobForm from './modules/form.vue';
import JobLogDrawer from './modules/log-drawer.vue';

const JOB_PERMISSION_CODES = SYSTEM_PERMISSION_CODES.job;

const { hasAccessByCodes } = useAccess();

interface JobFilter {
  advancedQuery: DataTableAdvancedQuery;
  jobName: string;
}

function createDefaultFilter(): JobFilter {
  return { advancedQuery: createAdvancedQuery([]), jobName: '' };
}

const filter = reactive<JobFilter>(createDefaultFilter());
const queryMode = ref<'advanced' | 'basic'>('basic');
const JOB_PAGE_KEY = 'system-job';

const basicQueryFields = computed(() => [
  {
    key: 'jobName',
    label: $t('page.system.job.jobName'),
    defaultVisible: true,
  },
]);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  { key: 'jobName', label: $t('page.system.job.jobName'), type: 'text' },
  { key: 'jobGroup', label: $t('page.system.job.jobGroup'), type: 'text' },
  {
    key: 'handlerName',
    label: $t('page.system.job.handlerName'),
    type: 'text',
  },
  {
    key: 'status',
    label: $t('page.system.job.status'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
  {
    key: 'lastRunTime',
    label: $t('page.system.job.lastRunTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
  {
    key: 'nextRunTime',
    label: $t('page.system.job.nextRunTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

const canEditJob = computed(() =>
  hasAccessByCodes([JOB_PERMISSION_CODES.update, JOB_PERMISSION_CODES.find]),
);

const [FormDrawer, formDrawerApi] = usePandaDrawer({
  connectedComponent: JobForm,
  destroyOnClose: true,
});

const [LogDrawer, logDrawerApi] = usePandaDrawer({
  connectedComponent: JobLogDrawer,
  destroyOnClose: true,
});

function handleCreate() {
  formDrawerApi.setData(null).open();
}

function handleEdit(row: SystemJobApi.Job) {
  if (!row.id) return;
  formDrawerApi.setData({ id: row.id }).open();
}

function handleLogs(row: SystemJobApi.Job) {
  logDrawerApi.setData(row).open();
}

/** 启用中的任务其下次执行时间已过期，说明即将触发或调度器存在堆积 */
function isDue(row: SystemJobApi.Job) {
  if (row.status !== 0 || !row.nextRunTime) return false;
  const next = new Date(row.nextRunTime.replaceAll('-', '/')).getTime();
  return !Number.isNaN(next) && next <= Date.now();
}

async function handleDelete(row: SystemJobApi.Job) {
  if (!row.id) return;
  const confirmed = await confirm({
    danger: true,
    title: $t('page.system.job.deleteConfirm'),
  });
  if (!confirmed) return;
  await deleteSystemJob(row.id);
  message.success($t('page.system.job.deleteSuccess'));
  await tableState.refresh();
}

async function handlePause(row: SystemJobApi.Job) {
  if (!row.id) return;
  const confirmed = await confirm({
    title: $t('page.system.job.pauseConfirm'),
  });
  if (!confirmed) return;
  await pauseSystemJob(row.id);
  message.success($t('page.system.job.pauseSuccess'));
  await tableState.refresh();
}

async function handleResume(row: SystemJobApi.Job) {
  if (!row.id) return;
  const confirmed = await confirm({
    title: $t('page.system.job.resumeConfirm'),
  });
  if (!confirmed) return;
  await resumeSystemJob(row.id);
  message.success($t('page.system.job.resumeSuccess'));
  await tableState.refresh();
}

async function handleRun(row: SystemJobApi.Job) {
  if (!row.id) return;
  const confirmed = await confirm({ title: $t('page.system.job.runConfirm') });
  if (!confirmed) return;
  await runSystemJob(row.id);
  message.success($t('page.system.job.runSuccess'));
  await tableState.refresh();
}

function textCell(value?: string, className?: string) {
  return h(
    'span',
    { class: className, title: value || undefined },
    value || '-',
  );
}

const columns = computed<AppColumnDef<SystemJobApi.Job>[]>(() => [
  indexColumn<SystemJobApi.Job>(),
  {
    accessorKey: 'jobName',
    id: 'jobName',
    size: 150,
    meta: { title: $t('page.system.job.jobName') },
    header: () => $t('page.system.job.jobName'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-medium text-foreground' },
        row.original.jobName || '-',
      ),
  },
  {
    accessorKey: 'jobGroup',
    id: 'jobGroup',
    size: 120,
    meta: { title: $t('page.system.job.jobGroup') },
    header: () => $t('page.system.job.jobGroup'),
    cell: ({ row }) => textCell(row.original.jobGroup),
  },
  {
    accessorKey: 'handlerClassName',
    id: 'handlerClassName',
    size: 190,
    meta: { title: $t('page.system.job.handlerClassName') },
    header: () => $t('page.system.job.handlerClassName'),
    cell: ({ row }) =>
      textCell(
        row.original.handlerClassName,
        'block truncate font-mono text-xs text-muted-foreground',
      ),
  },
  {
    accessorKey: 'handlerGroup',
    id: 'handlerGroup',
    size: 120,
    meta: { title: $t('page.system.job.handlerGroup') },
    header: () => $t('page.system.job.handlerGroup'),
    cell: ({ row }) => textCell(row.original.handlerGroup),
  },
  {
    accessorKey: 'handlerDescription',
    id: 'handlerDescription',
    size: 220,
    meta: { title: $t('page.system.job.handlerDescription') },
    header: () => $t('page.system.job.handlerDescription'),
    cell: ({ row }) =>
      textCell(row.original.handlerDescription, 'block truncate'),
  },
  {
    accessorKey: 'jobParams',
    id: 'jobParams',
    size: 180,
    meta: { title: $t('page.system.job.jobParams') },
    header: () => $t('page.system.job.jobParams'),
    cell: ({ row }) =>
      textCell(
        row.original.jobParams,
        'block truncate font-mono text-xs text-muted-foreground',
      ),
  },
  {
    accessorKey: 'cronExpression',
    id: 'cronExpression',
    size: 150,
    meta: { title: $t('page.system.job.cronExpression') },
    header: () => $t('page.system.job.cronExpression'),
    cell: ({ row }) =>
      textCell(
        row.original.cronExpression,
        'block truncate font-mono text-xs text-muted-foreground',
      ),
  },
  {
    accessorKey: 'status',
    id: 'status',
    size: 90,
    meta: { title: $t('page.system.job.status') },
    header: () => $t('page.system.job.status'),
    cell: ({ row }) =>
      h(
        StatusBadge,
        { tone: row.original.status === 0 ? 'success' : 'muted' },
        () => getStatusText(row.original.status),
      ),
  },
  {
    accessorKey: 'concurrent',
    id: 'concurrent',
    size: 110,
    meta: { title: $t('page.system.job.concurrent') },
    header: () => $t('page.system.job.concurrent'),
    cell: ({ row }) =>
      h('span', {}, getConcurrentText(row.original.concurrent)),
  },
  {
    accessorKey: 'lastRunTime',
    id: 'lastRunTime',
    size: 180,
    meta: { title: $t('page.system.job.lastRunTime') },
    header: () => $t('page.system.job.lastRunTime'),
    cell: ({ row }) => textCell(row.original.lastRunTime, 'tabular-nums'),
  },
  {
    accessorKey: 'nextRunTime',
    id: 'nextRunTime',
    size: 190,
    meta: { title: $t('page.system.job.nextRunTime') },
    header: () => $t('page.system.job.nextRunTime'),
    cell: ({ row }) => {
      const { nextRunTime } = row.original;
      if (!nextRunTime) {
        return h('span', { class: 'text-muted-foreground' }, '-');
      }
      return h('span', { class: 'inline-flex items-center gap-1.5' }, [
        h('span', { class: 'tabular-nums' }, nextRunTime),
        isDue(row.original)
          ? h(StatusBadge, { tone: 'warning' }, () =>
              $t('page.system.job.dueSoon'),
            )
          : null,
      ]);
    },
  },
  actionsColumn<SystemJobApi.Job>(180),
]);

const tableState = useServerDataTable<
  SystemJobApi.Job,
  SystemJobApi.QueryParams
>({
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
    const result = await pageSystemJobs({
      ...(advancedQuery ? { advancedQuery } : {}),
      jobName: filter.jobName || undefined,
      pageNo,
      pageSize,
    } as SystemJobApi.QueryParams);
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  pageSize: 20,
});

const { table } = tableState;

/** 点「搜索」：用当前查询条件重新查询 */
async function handleSearch() {
  await tableState.updateSearchParams({});
}

/** 清空查询条件并查询 */
async function handleReset() {
  Object.assign(filter, createDefaultFilter());
  await tableState.reset();
}

/** 行操作：与参考站一致，图标按钮；暂停/恢复按当前状态二选一 */
function buildRowActions(row: SystemJobApi.Job): RowAction[] {
  const enabled = row.status === 0;
  return [
    {
      hidden: !canEditJob.value,
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.job.edit'),
      onClick: () => handleEdit(row),
    },
    {
      hidden: !hasAccessByCodes([
        enabled ? JOB_PERMISSION_CODES.pause : JOB_PERMISSION_CODES.resume,
      ]),
      icon: enabled ? Pause : Play,
      key: 'toggle',
      label: enabled
        ? $t('page.system.job.pause')
        : $t('page.system.job.resume'),
      onClick: () => void (enabled ? handlePause(row) : handleResume(row)),
    },
    {
      hidden: !hasAccessByCodes([JOB_PERMISSION_CODES.run]),
      icon: RotateCw,
      key: 'run',
      label: $t('page.system.job.run'),
      onClick: () => void handleRun(row),
    },
    {
      hidden: !hasAccessByCodes([JOB_PERMISSION_CODES.queryLog]),
      icon: InspectionPanel,
      key: 'logs',
      label: $t('page.system.job.logs'),
      onClick: () => handleLogs(row),
    },
    {
      danger: true,
      hidden: !hasAccessByCodes([JOB_PERMISSION_CODES.delete]),
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.job.delete'),
      onClick: () => void handleDelete(row),
      overflow: true,
      separator: true,
    },
  ];
}
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="tableState.refresh" />
    <LogDrawer />

    <DataTableView
      v-model:advanced-query="filter.advancedQuery"
      v-model:query-mode="queryMode"
      :advanced-query-fields="advancedQueryFields"
      :basic-query-fields="basicQueryFields"
      :loading="tableState.loading.value"
      :page-key="JOB_PAGE_KEY"
      :table="table"
      :total="tableState.total.value"
      empty-text="暂无任务"
      @refresh="tableState.refresh"
      @reset="handleReset"
      @search="handleSearch"
    >
      <DataTableFilterField :label="$t('page.system.job.jobName')">
        <Input
          v-model="filter.jobName"
          :placeholder="$t('page.system.job.jobNamePlaceholder')"
        />
      </DataTableFilterField>

      <template #toolbar-actions>
        <TableAction
          :actions="[
            {
              label: $t('page.system.job.add'),
              type: 'primary',
              icon: Plus,
              auth: [JOB_PERMISSION_CODES.add],
              onClick: handleCreate,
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
