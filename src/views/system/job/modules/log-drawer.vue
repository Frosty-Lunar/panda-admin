<script lang="ts" setup>
import type { SystemJobApi } from '#/api/system/job';
import type { AppColumnDef } from '#/components/data-table';

import { computed, h, nextTick, reactive, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';

import { Trash2 } from '@panda-core/icons';
import {
  message,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@panda-core/shadcn-ui';

import { cleanSystemJobLogs, pageSystemJobLogs } from '#/api/system/job';
import {
  CRUD_FORM_DRAWER_WIDE_CLASS,
  DataTableFilterField,
  DataTableView,
  StatusBadge,
  useServerDataTable,
} from '#/components/data-table';
import { TableAction } from '#/components/table-action';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import {
  getLogStatusText,
  getTriggerTypeText,
  JOB_LOG_STATUS_OPTIONS,
  JOB_TRIGGER_TYPE_OPTIONS,
} from '../data';

const JOB_PERMISSION_CODES = SYSTEM_PERMISSION_CODES.job;

const currentJob = ref<SystemJobApi.Job>();

interface JobLogFilter {
  /** 空字符串表示不限制 */
  status: string;
  triggerType: string;
}

function createDefaultFilter(): JobLogFilter {
  return { status: '', triggerType: '' };
}

const filter = reactive<JobLogFilter>(createDefaultFilter());

function numberParam(value: string): number | undefined {
  return value === '' ? undefined : Number(value);
}

async function handleClean() {
  const jobId = currentJob.value?.id;
  if (jobId === undefined) {
    return;
  }
  if (
    !(await confirm({
      title: $t('page.system.job.cleanLogConfirm'),
      danger: true,
    }))
  ) {
    return;
  }
  await cleanSystemJobLogs(jobId);
  message.success($t('page.system.job.cleanLogSuccess'));
  await tableState.refresh();
}

/** 手动执行是蓝色胶囊，计划调度保持灰色 */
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
    size: 100,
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
    cell: ({ row }) => textCell(row.original.startTime, 'tabular-nums'),
  },
  {
    accessorKey: 'durationMs',
    id: 'durationMs',
    size: 120,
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
    size: 220,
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
]);

const tableState = useServerDataTable<
  SystemJobApi.Log,
  SystemJobApi.LogQueryParams
>({
  columns,
  // 抽屉未打开时不查，避免带着空 jobId 请求一次
  immediate: false,
  fetchPage: async ({ pageNo, pageSize }) => {
    const result = await pageSystemJobLogs({
      jobId: currentJob.value?.id,
      status: numberParam(filter.status),
      triggerType: numberParam(filter.triggerType),
      pageNo,
      pageSize,
    });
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

const [Drawer, drawerApi] = usePandaDrawer<SystemJobApi.Job>({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    currentJob.value = drawerApi.getData();
    await nextTick();
    // 换任务时沿用当前查询条件，只把页码拉回第一页
    await tableState.updateSearchParams({});
  },
});
</script>

<template>
  <Drawer
    :title="$t('page.system.job.logTitle')"
    :class="CRUD_FORM_DRAWER_WIDE_CLASS"
    :footer="false"
  >
    <DataTableView
      class="h-[calc(100vh-150px)] min-h-0"
      :loading="tableState.loading.value"
      :table="table"
      :total="tableState.total.value"
      empty-text="暂无执行日志"
      @refresh="tableState.refresh"
      @reset="handleReset"
      @search="handleSearch"
    >
      <DataTableFilterField :label="$t('page.system.job.logStatus')">
        <Select v-model="filter.status">
          <SelectTrigger>
            <SelectValue
              :placeholder="$t('page.system.job.logStatusPlaceholder')"
            />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem
                v-for="option in JOB_LOG_STATUS_OPTIONS"
                :key="option.value"
                :value="String(option.value)"
              >
                {{ option.label }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </DataTableFilterField>
      <DataTableFilterField :label="$t('page.system.job.triggerType')">
        <Select v-model="filter.triggerType">
          <SelectTrigger>
            <SelectValue
              :placeholder="$t('page.system.job.triggerTypePlaceholder')"
            />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem
                v-for="option in JOB_TRIGGER_TYPE_OPTIONS"
                :key="option.value"
                :value="String(option.value)"
              >
                {{ option.label }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </DataTableFilterField>

      <template #toolbar-actions>
        <TableAction
          :actions="[
            {
              label: $t('page.system.job.cleanLog'),
              danger: true,
              icon: Trash2,
              auth: [JOB_PERMISSION_CODES.cleanLog],
              onClick: handleClean,
            },
          ]"
        />
      </template>
    </DataTableView>
  </Drawer>
</template>
