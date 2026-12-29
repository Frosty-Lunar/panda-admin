<script lang="ts" setup>
import type { SystemJobApi } from '#/api/system/job';
import type {
  AppColumnDef,
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, h, ref } from 'vue';

import { Page, usePandaDrawer } from '@panda/common-ui';

import { Eye } from '@panda-core/icons';
import { Input, message, PandaSelect } from '@panda-core/shadcn-ui';

import { pageSystemJobLogs } from '#/api/system/job';
import {
  actionsColumn,
  createAdvancedQuery,
  CRUD_FORM_DRAWER_CLASS,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  normalizeAdvancedQuery,
  StatusBadge,
  useServerDataTable,
} from '#/components/data-table';
import { $t } from '#/locales';

import {
  getLogStatusText,
  getTriggerTypeText,
  JOB_LOG_STATUS_OPTIONS,
  JOB_TRIGGER_TYPE_OPTIONS,
} from '../../system/job/data';

/** 手动执行是蓝色胶囊，计划调度保持灰色，与后端 triggerType 语义一致 */
function triggerTone(triggerType?: number) {
  return triggerType === 1 ? 'info' : 'muted';
}

function logStatusTone(status?: number) {
  return status === 0 ? 'success' : 'danger';
}

function textCell(value?: string, className?: string) {
  return h(
    'span',
    { class: className, title: value || undefined },
    value || '-',
  );
}

const columns = computed<AppColumnDef<SystemJobApi.Log>[]>(() => [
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
    accessorKey: 'handlerName',
    id: 'handlerName',
    size: 150,
    meta: { title: $t('page.system.job.handlerName') },
    header: () => $t('page.system.job.handlerName'),
    cell: ({ row }) => textCell(row.original.handlerName),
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
    accessorKey: 'status',
    id: 'status',
    size: 90,
    meta: { title: $t('page.system.job.logStatus') },
    header: () => $t('page.system.job.logStatus'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: logStatusTone(row.original.status) }, () =>
        getLogStatusText(row.original.status),
      ),
  },
  {
    accessorKey: 'triggerType',
    id: 'triggerType',
    size: 100,
    meta: { title: $t('page.system.job.triggerType') },
    header: () => $t('page.system.job.triggerType'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: triggerTone(row.original.triggerType) }, () =>
        getTriggerTypeText(row.original.triggerType),
      ),
  },
  {
    accessorKey: 'startTime',
    id: 'startTime',
    size: 170,
    meta: { title: $t('page.system.job.startTime') },
    header: () => $t('page.system.job.startTime'),
    cell: ({ row }) => textCell(row.original.startTime),
  },
  {
    accessorKey: 'durationMs',
    id: 'durationMs',
    size: 110,
    meta: { title: $t('page.system.job.durationMs') },
    header: () => $t('page.system.job.durationMs'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'block text-right tabular-nums' },
        row.original.durationMs === undefined
          ? '-'
          : String(row.original.durationMs),
      ),
  },
  {
    accessorKey: 'errorMessage',
    id: 'errorMessage',
    size: 200,
    meta: { title: $t('page.system.job.errorMessage') },
    header: () => $t('page.system.job.errorMessage'),
    cell: ({ row }) =>
      textCell(
        row.original.errorMessage,
        row.original.errorMessage
          ? 'block truncate text-xs text-destructive'
          : 'block truncate text-xs text-muted-foreground',
      ),
  },
  actionsColumn<SystemJobApi.Log>(80),
]);

/** 筛选草稿：空字符串表示全部，点「搜索」才提交给表格 */
interface JobLogFilter {
  advancedQuery: DataTableAdvancedQuery;
  jobName: string;
  status: string;
  triggerType: string;
}

function createDefaultFilter(): JobLogFilter {
  return {
    advancedQuery: createAdvancedQuery([]),
    jobName: '',
    status: '',
    triggerType: '',
  };
}

const filter = ref<JobLogFilter>(createDefaultFilter());
const queryMode = ref<'advanced' | 'basic'>('basic');
const JOB_LOG_PAGE_KEY = 'monitor-job-log';

const basicQueryFields = computed(() => [
  {
    key: 'jobName',
    label: $t('page.system.job.jobName'),
    defaultVisible: true,
  },
  {
    key: 'triggerType',
    label: $t('page.system.job.triggerType'),
    defaultVisible: true,
  },
  {
    key: 'status',
    label: $t('page.system.job.logStatus'),
    defaultVisible: true,
  },
]);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  { key: 'jobName', label: $t('page.system.job.jobName'), type: 'text' },
  {
    key: 'triggerType',
    label: $t('page.system.job.triggerType'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
  {
    key: 'status',
    label: $t('page.system.job.logStatus'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
  {
    key: 'startTime',
    label: $t('page.system.job.startTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

function numberParam(value: string) {
  return value === '' ? undefined : Number(value);
}

const tableState = useServerDataTable<SystemJobApi.Log>({
  columns,
  fetchPage: async ({ pageNo, pageSize, ...search }) => {
    const params: SystemJobApi.LogQueryParams = {
      pageNo,
      pageSize,
      jobName: search.jobName,
      status: search.status,
      triggerType: search.triggerType,
      ...(search.advancedQuery ? { advancedQuery: search.advancedQuery } : {}),
    };
    const result = await pageSystemJobLogs(params);
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  pageSize: 20,
});

const { table } = tableState;

async function handleSearch() {
  const advancedQuery =
    queryMode.value === 'advanced'
      ? normalizeAdvancedQuery(
          filter.value.advancedQuery,
          advancedQueryFields.value,
        )
      : undefined;
  if (queryMode.value === 'advanced' && !advancedQuery) {
    message.warning($t('common.queryConditionIncomplete'));
    return;
  }
  await tableState.updateSearchParams({
    advancedQuery,
    jobName: filter.value.jobName.trim() || undefined,
    status: numberParam(filter.value.status),
    triggerType: numberParam(filter.value.triggerType),
  });
}

async function handleReset() {
  filter.value = createDefaultFilter();
  await tableState.reset();
}

const [DetailDrawer, detailDrawerApi] = usePandaDrawer<SystemJobApi.Log>({
  class: CRUD_FORM_DRAWER_CLASS,
  destroyOnClose: true,
  footer: false,
  showCancelButton: false,
  showConfirmButton: false,
  title: $t('page.system.job.logTitle'),
});

const detailRow = ref<SystemJobApi.Log>();

function handleDetail(row: SystemJobApi.Log) {
  detailRow.value = row;
  detailDrawerApi
    .setData(row)
    .setState({ title: row.jobName || $t('page.system.job.logTitle') })
    .open();
}

function buildRowActions(row: SystemJobApi.Log): RowAction[] {
  return [
    {
      icon: Eye,
      key: 'detail',
      label: '详情',
      onClick: () => handleDetail(row),
    },
  ];
}

interface DetailItem {
  label: string;
  value: string;
}

const detailItems = computed<DetailItem[]>(() => {
  const row = detailRow.value;
  if (!row) return [];
  return [
    { label: $t('page.system.job.jobName'), value: row.jobName || '-' },
    { label: $t('page.system.job.jobGroup'), value: row.jobGroup || '-' },
    { label: $t('page.system.job.handlerName'), value: row.handlerName || '-' },
    {
      label: $t('page.system.job.triggerType'),
      value: getTriggerTypeText(row.triggerType),
    },
    {
      label: $t('page.system.job.logStatus'),
      value: getLogStatusText(row.status),
    },
    { label: $t('page.system.job.startTime'), value: row.startTime || '-' },
    { label: '结束时间', value: row.endTime || '-' },
    {
      label: $t('page.system.job.durationMs'),
      value: row.durationMs === undefined ? '-' : String(row.durationMs),
    },
  ];
});
</script>

<template>
  <Page auto-content-height>
    <DetailDrawer>
      <div class="space-y-4">
        <dl class="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
          <div v-for="item in detailItems" :key="item.label" class="min-w-0">
            <dt class="text-[11px] text-muted-foreground">{{ item.label }}</dt>
            <dd
              class="mt-0.5 truncate text-xs font-medium text-foreground"
              :title="item.value"
            >
              {{ item.value }}
            </dd>
          </div>
        </dl>

        <section v-if="detailRow?.jobParams">
          <p class="text-[11px] text-muted-foreground">
            {{ $t('page.system.job.jobParams') }}
          </p>
          <pre
            class="mt-1 max-h-56 overflow-auto rounded-md border border-border bg-muted/40 p-3 text-xs break-all whitespace-pre-wrap text-foreground"
            >{{ detailRow.jobParams }}</pre>
        </section>

        <section v-if="detailRow?.errorMessage">
          <p class="text-[11px] text-muted-foreground">
            {{ $t('page.system.job.errorMessage') }}
          </p>
          <div
            class="mt-1 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs break-words whitespace-pre-wrap text-destructive"
          >
            {{ detailRow.errorMessage }}
          </div>
        </section>
      </div>
    </DetailDrawer>

    <DataTableView
      v-model:advanced-query="filter.advancedQuery"
      v-model:query-mode="queryMode"
      :advanced-query-fields="advancedQueryFields"
      :basic-query-fields="basicQueryFields"
      :loading="tableState.loading.value"
      :page-key="JOB_LOG_PAGE_KEY"
      :table="table"
      :total="tableState.total.value"
      empty-text="暂无执行日志"
      filter-title="查询条件"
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
      <DataTableFilterField :label="$t('page.system.job.triggerType')">
        <PandaSelect
          v-model="filter.triggerType"
          :options="
            JOB_TRIGGER_TYPE_OPTIONS.map((option) => ({
              label: option.label,
              value: String(option.value),
            }))
          "
          :placeholder="$t('page.system.job.triggerTypePlaceholder')"
          allow-clear
        />
      </DataTableFilterField>
      <DataTableFilterField :label="$t('page.system.job.logStatus')">
        <PandaSelect
          v-model="filter.status"
          :options="
            JOB_LOG_STATUS_OPTIONS.map((option) => ({
              label: option.label,
              value: String(option.value),
            }))
          "
          :placeholder="$t('page.system.job.logStatusPlaceholder')"
          allow-clear
        />
      </DataTableFilterField>

      <template #actions="{ row }">
        <DataTableRowActions :actions="buildRowActions(row)" />
      </template>
    </DataTableView>
  </Page>
</template>
