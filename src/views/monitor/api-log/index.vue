<script lang="ts" setup>
import type { ApiLogApi } from '#/api/monitor/api-log';
import type {
  AppColumnDef,
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, h, onMounted, reactive, ref } from 'vue';

import { useAccess } from '@panda/access';
import { Page, usePandaDrawer, usePandaModal } from '@panda/common-ui';
import { isEmpty } from '@panda/utils';

import { Download, Eraser, Eye, Trash2 } from '@panda-core/icons';
import {
  Button,
  DateRangePicker,
  Input,
  message,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@panda-core/shadcn-ui';

import {
  clearApiLogs,
  deleteApiLog,
  deleteApiLogs,
  exportApiLogs,
  pageApiLogs,
} from '#/api/monitor/api-log';
import {
  actionsColumn,
  createAdvancedQuery,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  normalizeAdvancedQuery,
  selectionColumn,
  StatusBadge,
  useServerDataTable,
} from '#/components/data-table';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';
import {
  dictValueParser,
  ensureDictsLoaded,
  getDictLabel,
  getDictOptions,
  getDictTagProps,
} from '#/utils/dict';
import { toDictTone } from '#/utils/dict-tone';
import {
  formatRangePickerValue,
  getDateRangePickerDefaultProps,
} from '#/utils/rangePickerProps';
import { MONITOR_PERMISSION_CODES } from '#/views/monitor/shared/permission-codes';

import { API_LOG_DICT_TYPE, REQUEST_METHOD_OPTIONS } from './data';
import CleanExpiredModal from './modules/clean-expired-modal.vue';
import DetailModal from './modules/detail-modal.vue';
import StatsCards from './modules/stats-cards.vue';

const PC = MONITOR_PERMISSION_CODES;
const { hasAccessByCodes } = useAccess();

const canExport = computed(() => hasAccessByCodes([PC.apiLog.export]));
const canDeleteBatch = computed(() =>
  hasAccessByCodes([PC.apiLog.deleteBatch]),
);
const canCleanExpired = computed(() =>
  hasAccessByCodes([PC.apiLog.cleanExpired]),
);
const canClear = computed(() => hasAccessByCodes([PC.apiLog.clear]));
const canDetail = computed(() => hasAccessByCodes([PC.apiLog.detail]));
const canDelete = computed(() => hasAccessByCodes([PC.apiLog.delete]));

type BadgeTone =
  | 'danger'
  | 'default'
  | 'info'
  | 'muted'
  | 'success'
  | 'warning';

function dictTone(typeCode: string, value: unknown): BadgeTone {
  const tone = toDictTone(
    getDictTagProps(typeCode, (value ?? '') as number | string).color,
  );
  return tone === 'destructive' ? 'danger' : tone;
}

/** 执行时长分级：快 / 正常 / 较慢，与详情弹层保持一致 */
function durationTone(ms?: number): BadgeTone {
  if (ms === null || ms === undefined) return 'muted';
  if (ms < 200) return 'success';
  if (ms < 1000) return 'warning';
  return 'danger';
}

/** 请求方式配色，沿用字典里的语义色 */
function methodTone(method?: string): BadgeTone {
  if (method === 'GET') return 'success';
  if (method === 'POST') return 'info';
  if (method === 'PUT') return 'warning';
  if (method === 'DELETE') return 'danger';
  if (method === 'PATCH') return 'info';
  return 'muted';
}

function successValue(success?: number) {
  return success === 1 ? '1' : '0';
}

const successOptions = computed(() =>
  getDictOptions(API_LOG_DICT_TYPE.STATUS, dictValueParser.boolean).map(
    (option) => ({ label: option.label, value: String(option.value) }),
  ),
);

interface ApiLogFilter {
  advancedQuery: DataTableAdvancedQuery;
  apiName: string;
  clientIp: string;
  requestMethod: string;
  startTime?: { end?: string; start?: string };
  success: string;
  username: string;
}

function createDefaultFilter(): ApiLogFilter {
  return {
    advancedQuery: createAdvancedQuery([]),
    apiName: '',
    clientIp: '',
    requestMethod: '',
    startTime: undefined,
    success: '',
    username: '',
  };
}

const filter = reactive<ApiLogFilter>(createDefaultFilter());
const queryMode = ref<'advanced' | 'basic'>('basic');
const API_LOG_PAGE_KEY = 'monitor-api-log';

const betaSuccessOptions = [
  { label: '成功', value: 'true' },
  { label: '失败', value: 'false' },
];

const basicQueryFields = computed(() => [
  {
    key: 'username',
    label: $t('page.monitor.apiLog.username'),
    defaultVisible: true,
  },
  {
    key: 'apiName',
    label: $t('page.monitor.apiLog.apiName'),
    defaultVisible: true,
  },
  {
    key: 'requestMethod',
    label: $t('page.monitor.apiLog.requestMethod'),
    defaultVisible: true,
  },
  {
    key: 'clientIp',
    label: $t('page.monitor.apiLog.clientIp'),
    defaultVisible: true,
  },
]);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  { key: 'username', label: $t('page.monitor.apiLog.username'), type: 'text' },
  { key: 'apiName', label: $t('page.monitor.apiLog.apiName'), type: 'text' },
  {
    key: 'requestMethod',
    label: $t('page.monitor.apiLog.requestMethod'),
    type: 'select',
    operators: ['eq', 'ne'],
    options: REQUEST_METHOD_OPTIONS,
  },
  { key: 'clientIp', label: $t('page.monitor.apiLog.clientIp'), type: 'text' },
  {
    key: 'success',
    label: $t('page.monitor.apiLog.success'),
    type: 'select',
    operators: ['eq', 'ne'],
    options: betaSuccessOptions,
  },
  {
    key: 'startTime',
    label: $t('page.monitor.apiLog.startTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

const columns = computed<AppColumnDef<ApiLogApi.ApiLog>[]>(() => [
  selectionColumn<ApiLogApi.ApiLog>(),
  {
    accessorKey: 'username',
    id: 'username',
    size: 100,
    meta: { title: $t('page.monitor.apiLog.username') },
    header: () => $t('page.monitor.apiLog.username'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.username || '-'),
  },
  {
    accessorKey: 'apiName',
    id: 'apiName',
    size: 160,
    meta: { title: $t('page.monitor.apiLog.apiName') },
    header: () => $t('page.monitor.apiLog.apiName'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-medium text-foreground' },
        row.original.apiName || '-',
      ),
  },
  {
    accessorKey: 'requestMethod',
    id: 'requestMethod',
    size: 90,
    meta: { title: $t('page.monitor.apiLog.requestMethod') },
    header: () => $t('page.monitor.apiLog.requestMethod'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: methodTone(row.original.requestMethod) }, () =>
        String(row.original.requestMethod ?? '-'),
      ),
  },
  {
    accessorKey: 'requestUrl',
    id: 'requestUrl',
    size: 200,
    meta: { title: $t('page.monitor.apiLog.requestUrl') },
    header: () => $t('page.monitor.apiLog.requestUrl'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-mono text-xs' },
        row.original.requestUrl || '-',
      ),
  },
  {
    accessorKey: 'clientIp',
    id: 'clientIp',
    size: 130,
    meta: { title: $t('page.monitor.apiLog.clientIp') },
    header: () => $t('page.monitor.apiLog.clientIp'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.clientIp || '-'),
  },
  {
    accessorKey: 'duration',
    id: 'duration',
    size: 120,
    meta: { title: $t('page.monitor.apiLog.duration') },
    header: () => $t('page.monitor.apiLog.duration'),
    cell: ({ row }) => {
      const value = row.original.duration;
      return h(
        StatusBadge,
        { tone: durationTone(value) },
        () => `${value ?? '-'}${$t('page.monitor.apiLog.durationUnit')}`,
      );
    },
  },
  {
    accessorKey: 'success',
    id: 'success',
    size: 90,
    meta: { title: $t('page.monitor.apiLog.success') },
    header: () => $t('page.monitor.apiLog.success'),
    cell: ({ row }) => {
      const value = successValue(row.original.success);
      return h(
        StatusBadge,
        { tone: dictTone(API_LOG_DICT_TYPE.STATUS, value) },
        () => getDictLabel(API_LOG_DICT_TYPE.STATUS, value),
      );
    },
  },
  {
    accessorKey: 'responseStatus',
    id: 'responseStatus',
    size: 100,
    meta: { title: $t('page.monitor.apiLog.responseStatus') },
    header: () => $t('page.monitor.apiLog.responseStatus'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate tabular-nums' },
        String(row.original.responseStatus ?? '-'),
      ),
  },
  {
    accessorKey: 'startTime',
    id: 'startTime',
    size: 170,
    meta: { title: $t('page.monitor.apiLog.startTime') },
    header: () => $t('page.monitor.apiLog.startTime'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.startTime || '-'),
  },
  actionsColumn<ApiLogApi.ApiLog>(140),
]);

function buildQueryParams(
  pageNo: number,
  pageSize: number,
): ApiLogApi.QueryParams {
  const params: Record<string, any> = { pageNo, pageSize };
  if (filter.username) params.username = filter.username;
  if (filter.apiName) params.apiName = filter.apiName;
  if (filter.requestMethod !== '') params.requestMethod = filter.requestMethod;
  if (filter.clientIp) params.clientIp = filter.clientIp;
  if (filter.success !== '') params.success = filter.success === 'true';
  if (queryMode.value === 'advanced') {
    const advancedQuery = normalizeAdvancedQuery(
      filter.advancedQuery,
      advancedQueryFields.value,
    );
    if (advancedQuery) params.advancedQuery = advancedQuery;
  }
  if (filter.startTime?.start) {
    // 后端参数为 LocalDateTime，GET 传参必须使用 ISO 格式（带 T）
    params.startTimeBegin = formatRangePickerValue(
      filter.startTime.start,
      'YYYY-MM-DDTHH:mm:ss',
    );
  }
  if (filter.startTime?.end) {
    params.startTimeEnd = formatRangePickerValue(
      filter.startTime.end,
      'YYYY-MM-DDTHH:mm:ss',
    );
  }
  return params as ApiLogApi.QueryParams;
}

const tableState = useServerDataTable<ApiLogApi.ApiLog, ApiLogApi.QueryParams>({
  columns,
  fetchPage: async ({ pageNo, pageSize }) => {
    const result = await pageApiLogs(buildQueryParams(pageNo, pageSize));
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  getRowId: (row) => String(row.id ?? ''),
  pageSize: 20,
});

const { table } = tableState;

async function handleSearch() {
  if (
    queryMode.value === 'advanced' &&
    !normalizeAdvancedQuery(filter.advancedQuery, advancedQueryFields.value)
  ) {
    message.warning($t('common.queryConditionIncomplete'));
    return;
  }
  await tableState.updateSearchParams({});
}

async function handleReset() {
  Object.assign(filter, createDefaultFilter());
  await tableState.reset();
}

function onRefresh() {
  tableState.clearSelection();
  void tableState.refresh();
}

const checkedIds = computed(() =>
  tableState.selectedRows.value
    .map((item) => item.id)
    .filter((id): id is ApiLogApi.Id => id !== undefined && id !== null),
);

async function handleDelete(row: ApiLogApi.ApiLog) {
  if (!row.id) {
    return;
  }
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.apiLog.deleteConfirm'),
  });
  if (!confirmed) {
    return;
  }
  await deleteApiLog(row.id);
  message.success($t('page.monitor.apiLog.deleteSuccess'));
  onRefresh();
}

async function handleDeleteBatch() {
  if (isEmpty(checkedIds.value)) {
    message.warning($t('page.monitor.apiLog.selectDeleteWarning'));
    return;
  }
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.apiLog.deleteBatchConfirm'),
  });
  if (!confirmed) {
    return;
  }
  await deleteApiLogs(checkedIds.value);
  message.success($t('page.monitor.apiLog.batchDeleteSuccess'));
  onRefresh();
}

async function handleClear() {
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.apiLog.clearConfirm'),
  });
  if (!confirmed) {
    return;
  }
  await clearApiLogs();
  message.success($t('page.monitor.apiLog.clearSuccess'));
  onRefresh();
}

const [CleanExpiredModalComp, cleanExpiredModalApi] = usePandaModal({
  connectedComponent: CleanExpiredModal,
});

function handleCleanExpired() {
  cleanExpiredModalApi.open();
}

async function handleExport() {
  const params: Record<string, any> = {};
  if (filter.username) params.username = filter.username;
  if (filter.apiName) params.apiName = filter.apiName;
  if (filter.requestMethod !== '') params.requestMethod = filter.requestMethod;
  if (filter.clientIp) params.clientIp = filter.clientIp;
  if (filter.success !== '') params.success = filter.success === 'true';
  if (filter.startTime?.start) {
    params.startTimeBegin = formatRangePickerValue(
      filter.startTime.start,
      'YYYY-MM-DDTHH:mm:ss',
    );
  }
  if (filter.startTime?.end) {
    params.startTimeEnd = formatRangePickerValue(
      filter.startTime.end,
      'YYYY-MM-DDTHH:mm:ss',
    );
  }

  const blob = await exportApiLogs(params);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `接口日志_${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
  window.URL.revokeObjectURL(url);
  message.success($t('page.monitor.apiLog.exportSuccess'));
}

const [DetailDrawerComp, detailDrawerApi] = usePandaDrawer({
  connectedComponent: DetailModal,
});

function handleDetail(row: ApiLogApi.ApiLog) {
  detailDrawerApi.setData(row).open();
}

function buildRowActions(row: ApiLogApi.ApiLog): RowAction[] {
  return [
    {
      hidden: !canDetail.value,
      icon: Eye,
      key: 'detail',
      label: $t('page.monitor.apiLog.detail'),
      onClick: () => handleDetail(row),
    },
    {
      danger: true,
      hidden: !canDelete.value,
      icon: Trash2,
      key: 'delete',
      label: $t('page.monitor.apiLog.delete'),
      onClick: () => void handleDelete(row),
    },
  ];
}

onMounted(() => {
  void ensureDictsLoaded([API_LOG_DICT_TYPE.STATUS]);
});
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full min-h-0 flex-col gap-2">
      <StatsCards />
      <DetailDrawerComp />
      <CleanExpiredModalComp @success="onRefresh" />

      <DataTableView
        v-model:advanced-query="filter.advancedQuery"
        v-model:query-mode="queryMode"
        :advanced-query-fields="advancedQueryFields"
        :basic-query-fields="basicQueryFields"
        class="min-h-0 flex-1"
        :loading="tableState.loading.value"
        :page-key="API_LOG_PAGE_KEY"
        :table="table"
        :total="tableState.total.value"
        empty-text="暂无接口日志"
        @refresh="onRefresh"
        @reset="handleReset"
        @search="handleSearch"
      >
        <DataTableFilterField :label="$t('page.monitor.apiLog.username')">
          <Input
            v-model="filter.username"
            :placeholder="$t('page.monitor.apiLog.usernamePlaceholder')"
          />
        </DataTableFilterField>
        <DataTableFilterField :label="$t('page.monitor.apiLog.apiName')">
          <Input
            v-model="filter.apiName"
            :placeholder="$t('page.monitor.apiLog.apiNamePlaceholder')"
          />
        </DataTableFilterField>
        <DataTableFilterField :label="$t('page.monitor.apiLog.requestMethod')">
          <Select v-model="filter.requestMethod">
            <SelectTrigger>
              <SelectValue
                :placeholder="
                  $t('page.monitor.apiLog.requestMethodPlaceholder')
                "
              />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem
                  v-for="option in REQUEST_METHOD_OPTIONS"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </DataTableFilterField>
        <DataTableFilterField :label="$t('page.monitor.apiLog.clientIp')">
          <Input
            v-model="filter.clientIp"
            :placeholder="$t('page.monitor.apiLog.clientIpPlaceholder')"
          />
        </DataTableFilterField>
        <DataTableFilterField :label="$t('page.monitor.apiLog.success')">
          <Select v-model="filter.success">
            <SelectTrigger>
              <SelectValue placeholder="请选择成功状态" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem
                  v-for="option in successOptions"
                  :key="option.value"
                  :value="option.value"
                >
                  {{ option.label }}
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </DataTableFilterField>
        <DataTableFilterField :label="$t('page.monitor.apiLog.startTime')">
          <DateRangePicker
            v-bind="getDateRangePickerDefaultProps()"
            :model-value="filter.startTime"
            @update:model-value="
              (value) => (filter.startTime = value as ApiLogFilter['startTime'])
            "
          />
        </DataTableFilterField>
        <template #toolbar-actions>
          <Button v-if="canExport" size="sm" @click="handleExport">
            <Download class="size-4" />
            {{ $t('page.monitor.apiLog.export') }}
          </Button>
          <Button
            v-if="canDeleteBatch"
            :disabled="isEmpty(checkedIds)"
            size="sm"
            variant="destructive"
            @click="handleDeleteBatch"
          >
            <Trash2 class="size-4" />
            {{ $t('page.monitor.apiLog.batchDelete') }}
          </Button>
          <Button
            v-if="canCleanExpired"
            size="sm"
            variant="outline"
            @click="handleCleanExpired"
          >
            <Eraser class="size-4" />
            {{ $t('page.monitor.apiLog.cleanExpired') }}
          </Button>
          <Button
            v-if="canClear"
            size="sm"
            variant="destructive"
            @click="handleClear"
          >
            <Trash2 class="size-4" />
            {{ $t('page.monitor.apiLog.clear') }}
          </Button>
        </template>
        <template #actions="{ row }">
          <DataTableRowActions :actions="buildRowActions(row)" />
        </template>
      </DataTableView>
    </div>
  </Page>
</template>
