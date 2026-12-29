<script lang="ts" setup>
import type { LoginLogApi } from '#/api/monitor/login-log';
import type {
  AppColumnDef,
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, h, onBeforeUnmount, reactive, ref } from 'vue';

import { useAccess } from '@panda/access';
import { Page, usePandaDrawer } from '@panda/common-ui';
import { isEmpty } from '@panda/utils';

import { Download, Eye, Trash2 } from '@panda-core/icons';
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
  deleteLoginLog,
  deleteLoginLogs,
  exportLoginLogs,
  pageLoginLogs,
} from '#/api/monitor/login-log';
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

import { DICT_TYPE } from './data';
import DetailModal from './modules/detail-modal.vue';
import { formatLoginLogDuration } from './utils';

const PC = MONITOR_PERMISSION_CODES;
const { hasAccessByCodes } = useAccess();

const canExport = computed(() => hasAccessByCodes([PC.loginLog.export]));
const canBatchDelete = computed(() =>
  hasAccessByCodes([PC.loginLog.batchDelete]),
);
const canView = computed(() => hasAccessByCodes([PC.loginLog.get]));
const canDelete = computed(() => hasAccessByCodes([PC.loginLog.delete]));

type BadgeTone =
  | 'danger'
  | 'default'
  | 'info'
  | 'muted'
  | 'success'
  | 'warning';

/** 字典里的 antd 色名收敛成状态胶囊的语义色 */
function dictTone(typeCode: string, value: unknown): BadgeTone {
  const tone = toDictTone(
    getDictTagProps(typeCode, (value ?? '') as number | string).color,
  );
  return tone === 'destructive' ? 'danger' : tone;
}

interface LoginLogFilter {
  advancedQuery: DataTableAdvancedQuery;
  loginIp: string;
  loginStatus: string;
  loginTime?: { end?: string; start?: string };
  loginType: string;
  realName: string;
  username: string;
}

function createDefaultFilter(): LoginLogFilter {
  return {
    advancedQuery: createAdvancedQuery([]),
    loginIp: '',
    loginStatus: '',
    loginTime: undefined,
    loginType: '',
    realName: '',
    username: '',
  };
}

const filter = reactive<LoginLogFilter>(createDefaultFilter());
const queryMode = ref<'advanced' | 'basic'>('basic');
const LOGIN_LOG_PAGE_KEY = 'monitor-login-log';

const basicQueryFields = computed(() => [
  {
    key: 'username',
    label: $t('page.monitor.loginLog.username'),
    defaultVisible: true,
  },
  {
    key: 'realName',
    label: $t('page.monitor.loginLog.realName'),
    defaultVisible: true,
  },
  {
    key: 'loginIp',
    label: $t('page.monitor.loginLog.loginIp'),
    defaultVisible: true,
  },
  {
    key: 'loginStatus',
    label: $t('page.monitor.loginLog.loginStatus'),
    defaultVisible: true,
  },
]);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  {
    key: 'username',
    label: $t('page.monitor.loginLog.username'),
    type: 'text',
  },
  {
    key: 'realName',
    label: $t('page.monitor.loginLog.realName'),
    type: 'text',
  },
  { key: 'loginIp', label: $t('page.monitor.loginLog.loginIp'), type: 'text' },
  { key: 'browser', label: $t('page.monitor.loginLog.browser'), type: 'text' },
  { key: 'os', label: $t('page.monitor.loginLog.os'), type: 'text' },
  {
    key: 'loginStatus',
    label: $t('page.monitor.loginLog.loginStatus'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
  {
    key: 'loginType',
    label: $t('page.monitor.loginLog.loginType'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
  {
    key: 'loginTime',
    label: $t('page.monitor.loginLog.loginTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

function numberParam(value: string): number | undefined {
  return value === '' ? undefined : Number(value);
}

const loginStatusOptions = computed(() =>
  getDictOptions(DICT_TYPE.LOGIN_STATUS, dictValueParser.number).map(
    (option) => ({ label: option.label, value: String(option.value) }),
  ),
);

const loginTypeOptions = computed(() =>
  getDictOptions(DICT_TYPE.LOGIN_TYPE, dictValueParser.number).map(
    (option) => ({
      label: option.label,
      value: String(option.value),
    }),
  ),
);

/** 在线时长实时刷新：仅影响在线用户的显示 */
const now = ref(Date.now());
let timer: null | ReturnType<typeof setInterval> = setInterval(() => {
  now.value = Date.now();
}, 1000);
onBeforeUnmount(() => {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
});

function getDurationDisplay(row: LoginLogApi.LoginLog): string {
  if (!row.online) return row.durationFormatted || '-';
  if (!row.loginTime) return row.durationFormatted || '-';
  const loginTime = new Date(row.loginTime).getTime();
  if (Number.isNaN(loginTime)) return row.durationFormatted || '-';
  const seconds = Math.max(0, Math.floor((now.value - loginTime) / 1000));
  return formatLoginLogDuration(seconds);
}

const columns = computed<AppColumnDef<LoginLogApi.LoginLog>[]>(() => [
  selectionColumn<LoginLogApi.LoginLog>(),
  {
    accessorKey: 'username',
    id: 'username',
    size: 120,
    meta: { title: $t('page.monitor.loginLog.username') },
    header: () => $t('page.monitor.loginLog.username'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-medium text-foreground' },
        row.original.username || '-',
      ),
  },
  {
    accessorKey: 'realName',
    id: 'realName',
    size: 120,
    meta: { title: $t('page.monitor.loginLog.realName') },
    header: () => $t('page.monitor.loginLog.realName'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.realName || '-'),
  },
  {
    accessorKey: 'loginIp',
    id: 'loginIp',
    size: 140,
    meta: { title: $t('page.monitor.loginLog.loginIp') },
    header: () => $t('page.monitor.loginLog.loginIp'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.loginIp || '-'),
  },
  {
    accessorKey: 'loginLocation',
    id: 'loginLocation',
    size: 140,
    meta: { title: $t('page.monitor.loginLog.loginLocation') },
    header: () => $t('page.monitor.loginLog.loginLocation'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.loginLocation || '-'),
  },
  {
    accessorKey: 'browser',
    id: 'browser',
    size: 120,
    meta: { title: $t('page.monitor.loginLog.browser') },
    header: () => $t('page.monitor.loginLog.browser'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.browser || '-'),
  },
  {
    accessorKey: 'os',
    id: 'os',
    size: 120,
    meta: { title: $t('page.monitor.loginLog.os') },
    header: () => $t('page.monitor.loginLog.os'),
    cell: ({ row }) => h('span', { class: 'truncate' }, row.original.os || '-'),
  },
  {
    accessorKey: 'loginType',
    id: 'loginType',
    size: 120,
    meta: { title: $t('page.monitor.loginLog.loginType') },
    header: () => $t('page.monitor.loginLog.loginType'),
    cell: ({ row }) => {
      const value = row.original.loginType;
      if (value === null || value === undefined) {
        return h('span', {}, '-');
      }
      return h(
        StatusBadge,
        { tone: dictTone(DICT_TYPE.LOGIN_TYPE, value) },
        () => getDictLabel(DICT_TYPE.LOGIN_TYPE, value),
      );
    },
  },
  {
    accessorKey: 'loginStatus',
    id: 'loginStatus',
    size: 100,
    meta: { title: $t('page.monitor.loginLog.loginStatus') },
    header: () => $t('page.monitor.loginLog.loginStatus'),
    cell: ({ row }) => {
      const value = row.original.loginStatus;
      if (value === null || value === undefined) {
        return h('span', {}, '-');
      }
      return h(
        StatusBadge,
        { tone: dictTone(DICT_TYPE.LOGIN_STATUS, value) },
        () => getDictLabel(DICT_TYPE.LOGIN_STATUS, value),
      );
    },
  },
  {
    id: 'onlineStatus',
    size: 90,
    meta: { title: $t('page.monitor.loginLog.onlineStatus') },
    header: () => $t('page.monitor.loginLog.onlineStatus'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: row.original.online ? 'info' : 'muted' }, () =>
        row.original.online
          ? $t('page.monitor.loginLog.online')
          : $t('page.monitor.loginLog.offline'),
      ),
  },
  {
    accessorKey: 'loginMessage',
    id: 'loginMessage',
    size: 160,
    meta: { title: $t('page.monitor.loginLog.loginMessage') },
    header: () => $t('page.monitor.loginLog.loginMessage'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.loginMessage || '-'),
  },
  {
    accessorKey: 'loginTime',
    id: 'loginTime',
    size: 180,
    meta: { title: $t('page.monitor.loginLog.loginTime') },
    header: () => $t('page.monitor.loginLog.loginTime'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.loginTime || '-'),
  },
  {
    id: 'duration',
    size: 130,
    meta: { title: $t('page.monitor.loginLog.duration') },
    header: () => $t('page.monitor.loginLog.duration'),
    cell: ({ row }) => {
      const children: any[] = [h('span', {}, getDurationDisplay(row.original))];
      if (row.original.online) {
        children.push(
          h(StatusBadge, { class: 'text-xs', tone: 'info' }, () =>
            $t('page.monitor.loginLog.online'),
          ),
        );
      }
      return h('span', { class: 'flex items-center gap-1' }, children);
    },
  },
  actionsColumn<LoginLogApi.LoginLog>(140),
]);

function buildFilterParams(): LoginLogApi.ExportParams {
  const params: LoginLogApi.ExportParams = {};
  if (filter.username) params.username = filter.username;
  if (filter.realName) params.realName = filter.realName;
  if (filter.loginIp) params.loginIp = filter.loginIp;
  const loginStatus = numberParam(filter.loginStatus);
  if (loginStatus !== undefined) params.loginStatus = loginStatus;
  const loginType = numberParam(filter.loginType);
  if (loginType !== undefined) params.loginType = loginType;
  const loginStartTimeText = formatRangePickerValue(filter.loginTime?.start);
  const loginEndTimeText = formatRangePickerValue(filter.loginTime?.end);
  if (loginStartTimeText) params.loginStartTime = loginStartTimeText;
  if (loginEndTimeText) params.loginEndTime = loginEndTimeText;
  if (queryMode.value === 'advanced') {
    const advancedQuery = normalizeAdvancedQuery(
      filter.advancedQuery,
      advancedQueryFields.value,
    );
    if (advancedQuery) {
      (params as Record<string, any>).advancedQuery = advancedQuery;
    }
  }
  return params;
}

const tableState = useServerDataTable<
  LoginLogApi.LoginLog,
  LoginLogApi.QueryParams
>({
  columns,
  fetchPage: async ({ pageNo, pageSize }) => {
    const result = await pageLoginLogs({
      ...buildFilterParams(),
      pageNo,
      pageSize,
    });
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
    .filter((id): id is LoginLogApi.Id => id !== undefined && id !== null),
);

const hasOnlineChecked = computed(() =>
  tableState.selectedRows.value.some((item) => item.online),
);

async function handleDelete(row: LoginLogApi.LoginLog) {
  if (row.online) {
    message.warning($t('page.monitor.loginLog.onlineDeleteWarning'));
    return;
  }
  if (!row.id) {
    return;
  }
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.loginLog.deleteConfirm'),
  });
  if (!confirmed) {
    return;
  }
  await deleteLoginLog(row.id);
  message.success($t('page.monitor.loginLog.deleteSuccess'));
  onRefresh();
}

async function handleDeleteBatch() {
  if (isEmpty(checkedIds.value)) {
    message.warning($t('page.monitor.loginLog.selectDeleteWarning'));
    return;
  }
  if (hasOnlineChecked.value) {
    message.warning($t('page.monitor.loginLog.onlineBatchDeleteWarning'));
    return;
  }
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.loginLog.deleteBatchConfirm'),
  });
  if (!confirmed) {
    return;
  }
  await deleteLoginLogs(checkedIds.value);
  message.success($t('page.monitor.loginLog.batchDeleteSuccess'));
  onRefresh();
}

async function handleExport() {
  const blob = await exportLoginLogs(buildFilterParams());
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `登录日志_${new Date().toISOString().slice(0, 10)}.xlsx`;
  link.click();
  window.URL.revokeObjectURL(url);
  message.success($t('page.monitor.loginLog.exportSuccess'));
}

const [DetailDrawerComp, detailDrawerApi] = usePandaDrawer({
  connectedComponent: DetailModal,
});

function handleDetail(row: LoginLogApi.LoginLog) {
  detailDrawerApi.setData(row).open();
}

function buildRowActions(row: LoginLogApi.LoginLog): RowAction[] {
  return [
    {
      hidden: !canView.value,
      icon: Eye,
      key: 'detail',
      label: $t('page.monitor.loginLog.detail'),
      onClick: () => handleDetail(row),
    },
    {
      danger: true,
      disabled: !!row.online,
      hidden: !canDelete.value,
      icon: Trash2,
      key: 'delete',
      label: $t('page.monitor.loginLog.delete'),
      onClick: () => void handleDelete(row),
    },
  ];
}

void ensureDictsLoaded([DICT_TYPE.LOGIN_TYPE, DICT_TYPE.LOGIN_STATUS]);
</script>

<template>
  <Page auto-content-height>
    <DetailDrawerComp />

    <DataTableView
      v-model:advanced-query="filter.advancedQuery"
      v-model:query-mode="queryMode"
      :advanced-query-fields="advancedQueryFields"
      :basic-query-fields="basicQueryFields"
      :loading="tableState.loading.value"
      :page-key="LOGIN_LOG_PAGE_KEY"
      :table="table"
      :total="tableState.total.value"
      empty-text="暂无登录日志"
      @refresh="onRefresh"
      @reset="handleReset"
      @search="handleSearch"
    >
      <DataTableFilterField :label="$t('page.monitor.loginLog.username')">
        <Input
          v-model="filter.username"
          :placeholder="$t('page.monitor.loginLog.usernamePlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField :label="$t('page.monitor.loginLog.realName')">
        <Input
          v-model="filter.realName"
          :placeholder="$t('page.monitor.loginLog.realNamePlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField :label="$t('page.monitor.loginLog.loginIp')">
        <Input
          v-model="filter.loginIp"
          :placeholder="$t('page.monitor.loginLog.loginIpPlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField :label="$t('page.monitor.loginLog.loginStatus')">
        <Select v-model="filter.loginStatus">
          <SelectTrigger>
            <SelectValue
              :placeholder="$t('page.monitor.loginLog.loginStatusPlaceholder')"
            />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem
                v-for="option in loginStatusOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </DataTableFilterField>
      <DataTableFilterField :label="$t('page.monitor.loginLog.loginType')">
        <Select v-model="filter.loginType">
          <SelectTrigger>
            <SelectValue placeholder="请选择登录类型" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem
                v-for="option in loginTypeOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </DataTableFilterField>
      <DataTableFilterField :label="$t('page.monitor.loginLog.loginTime')">
        <DateRangePicker
          v-bind="getDateRangePickerDefaultProps()"
          :model-value="filter.loginTime"
          @update:model-value="
            (value) => (filter.loginTime = value as LoginLogFilter['loginTime'])
          "
        />
      </DataTableFilterField>
      <template #toolbar-actions>
        <Button v-if="canExport" size="sm" @click="handleExport">
          <Download class="size-4" />
          {{ $t('page.monitor.loginLog.export') }}
        </Button>
        <Button
          v-if="canBatchDelete"
          :disabled="isEmpty(checkedIds) || hasOnlineChecked"
          size="sm"
          variant="destructive"
          @click="handleDeleteBatch"
        >
          <Trash2 class="size-4" />
          {{ $t('page.monitor.loginLog.batchDelete') }}
        </Button>
      </template>
      <template #actions="{ row }">
        <DataTableRowActions :actions="buildRowActions(row)" />
      </template>
    </DataTableView>
  </Page>
</template>
