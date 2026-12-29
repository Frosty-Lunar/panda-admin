<script lang="ts" setup>
import type { OnlineUserApi } from '#/api/monitor/online-user';
import type {
  AppColumnDef,
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, h, reactive, ref } from 'vue';

import { useAccess } from '@panda/access';
import { Page } from '@panda/common-ui';

import { LogOut, PowerOff } from '@panda-core/icons';
import { Input, message } from '@panda-core/shadcn-ui';

import {
  forceLogoutAllOnlineUserSessions,
  forceLogoutOnlineUser,
  pageOnlineUsers,
} from '#/api/monitor/online-user';
import {
  actionsColumn,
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
import { MONITOR_PERMISSION_CODES } from '#/views/monitor/shared/permission-codes';

import OnlineStatsCards from './modules/stats-cards.vue';

const PC = MONITOR_PERMISSION_CODES;
const { hasAccessByCodes } = useAccess();

const canForceLogout = computed(() =>
  hasAccessByCodes([PC.onlineUser.forceLogout]),
);

const onlineStatsRef = ref<null | { refresh: () => Promise<void> }>(null);

interface OnlineUserFilter {
  advancedQuery: DataTableAdvancedQuery;
  loginIp: string;
  realName: string;
  username: string;
}

function createDefaultFilter(): OnlineUserFilter {
  return {
    advancedQuery: createAdvancedQuery([]),
    loginIp: '',
    realName: '',
    username: '',
  };
}

const filter = reactive<OnlineUserFilter>(createDefaultFilter());
const queryMode = ref<'advanced' | 'basic'>('basic');
const ONLINE_USER_PAGE_KEY = 'monitor-online-user';

const basicQueryFields = computed(() => [
  {
    key: 'username',
    label: $t('page.monitor.onlineUser.username'),
    defaultVisible: true,
  },
  {
    key: 'realName',
    label: $t('page.monitor.onlineUser.realName'),
    defaultVisible: true,
  },
  {
    key: 'loginIp',
    label: $t('page.monitor.onlineUser.loginIp'),
    defaultVisible: true,
  },
]);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  {
    key: 'username',
    label: $t('page.monitor.onlineUser.username'),
    type: 'text',
  },
  {
    key: 'realName',
    label: $t('page.monitor.onlineUser.realName'),
    type: 'text',
  },
  {
    key: 'loginIp',
    label: $t('page.monitor.onlineUser.loginIp'),
    type: 'text',
  },
  {
    key: 'loginLocation',
    label: $t('page.monitor.onlineUser.loginLocation'),
    type: 'text',
  },
  {
    key: 'browser',
    label: $t('page.monitor.onlineUser.browser'),
    type: 'text',
  },
  { key: 'os', label: $t('page.monitor.onlineUser.os'), type: 'text' },
]);

const columns = computed<AppColumnDef<OnlineUserApi.OnlineUser>[]>(() => [
  {
    accessorKey: 'username',
    id: 'username',
    size: 120,
    meta: { title: $t('page.monitor.onlineUser.username') },
    header: () => $t('page.monitor.onlineUser.username'),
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
    meta: { title: $t('page.monitor.onlineUser.realName') },
    header: () => $t('page.monitor.onlineUser.realName'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.realName || '-'),
  },
  {
    accessorKey: 'loginIp',
    id: 'loginIp',
    size: 140,
    meta: { title: $t('page.monitor.onlineUser.loginIp') },
    header: () => $t('page.monitor.onlineUser.loginIp'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.loginIp || '-'),
  },
  {
    accessorKey: 'loginLocation',
    id: 'loginLocation',
    size: 140,
    meta: { title: $t('page.monitor.onlineUser.loginLocation') },
    header: () => $t('page.monitor.onlineUser.loginLocation'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.loginLocation || '-'),
  },
  {
    accessorKey: 'browser',
    id: 'browser',
    size: 140,
    meta: { title: $t('page.monitor.onlineUser.browser') },
    header: () => $t('page.monitor.onlineUser.browser'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.browser || '-'),
  },
  {
    accessorKey: 'os',
    id: 'os',
    size: 140,
    meta: { title: $t('page.monitor.onlineUser.os') },
    header: () => $t('page.monitor.onlineUser.os'),
    cell: ({ row }) => h('span', { class: 'truncate' }, row.original.os || '-'),
  },
  {
    id: 'duration',
    size: 140,
    meta: { title: $t('page.monitor.onlineUser.duration') },
    header: () => $t('page.monitor.onlineUser.duration'),
    cell: ({ row }) =>
      h('span', { class: 'flex items-center gap-1' }, [
        h('span', {}, row.original.durationFormatted || '-'),
        h(StatusBadge, { class: 'text-xs', tone: 'info' }, () =>
          $t('page.monitor.onlineUser.online'),
        ),
      ]),
  },
  actionsColumn<OnlineUserApi.OnlineUser>(240),
]);

const tableState = useServerDataTable<
  OnlineUserApi.OnlineUser,
  OnlineUserApi.QueryParams
>({
  columns,
  fetchPage: async ({ pageNo, pageSize }) => {
    const params: OnlineUserApi.QueryParams = { pageNo, pageSize };
    if (filter.username) params.username = filter.username;
    if (filter.realName) params.realName = filter.realName;
    if (filter.loginIp) params.loginIp = filter.loginIp;
    if (queryMode.value === 'advanced') {
      const advancedQuery = normalizeAdvancedQuery(
        filter.advancedQuery,
        advancedQueryFields.value,
      );
      if (advancedQuery) {
        (params as Record<string, any>).advancedQuery = advancedQuery;
      }
    }
    const result = await pageOnlineUsers(params);
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  // 同一账号可有多个会话，sessionId 才是唯一标识
  getRowId: (row) => String(row.sessionId),
  pageSize: 20,
});

const { table } = tableState;

async function handleSearch() {
  await tableState.updateSearchParams({});
}

async function handleReset() {
  Object.assign(filter, createDefaultFilter());
  await tableState.reset();
}

async function refreshAll() {
  await tableState.refresh();
  await onlineStatsRef.value?.refresh();
}

async function handleForceLogout(row: OnlineUserApi.OnlineUser) {
  if (!row.sessionId) {
    return;
  }
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.onlineUser.forceLogoutConfirm'),
  });
  if (!confirmed) {
    return;
  }
  await forceLogoutOnlineUser(row.sessionId);
  message.success($t('page.monitor.onlineUser.forceLogoutSuccess'));
  await refreshAll();
}

async function handleForceLogoutAll(row: OnlineUserApi.OnlineUser) {
  if (row.userId === undefined || row.userId === null) {
    return;
  }
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.onlineUser.forceLogoutAllConfirm'),
  });
  if (!confirmed) {
    return;
  }
  await forceLogoutAllOnlineUserSessions(row.userId);
  message.success($t('page.monitor.onlineUser.forceLogoutSuccess'));
  await refreshAll();
}

function buildRowActions(row: OnlineUserApi.OnlineUser): RowAction[] {
  return [
    {
      disabled: !row.sessionId,
      hidden: !canForceLogout.value,
      icon: LogOut,
      key: 'forceLogout',
      label: $t('page.monitor.onlineUser.forceLogout'),
      onClick: () => void handleForceLogout(row),
    },
    {
      disabled: row.userId === undefined || row.userId === null,
      hidden: !canForceLogout.value,
      icon: PowerOff,
      key: 'forceLogoutAll',
      label: $t('page.monitor.onlineUser.forceLogoutAll'),
      onClick: () => void handleForceLogoutAll(row),
    },
  ];
}
</script>

<template>
  <Page auto-content-height>
    <div class="flex h-full min-h-0 flex-col gap-2">
      <OnlineStatsCards ref="onlineStatsRef" />

      <DataTableView
        v-model:advanced-query="filter.advancedQuery"
        v-model:query-mode="queryMode"
        :advanced-query-fields="advancedQueryFields"
        :basic-query-fields="basicQueryFields"
        class="min-h-0 flex-1"
        :loading="tableState.loading.value"
        :page-key="ONLINE_USER_PAGE_KEY"
        :table="table"
        :total="tableState.total.value"
        empty-text="暂无在线用户"
        @refresh="refreshAll"
        @reset="handleReset"
        @search="handleSearch"
      >
        <DataTableFilterField :label="$t('page.monitor.onlineUser.username')">
          <Input
            v-model="filter.username"
            :placeholder="$t('page.monitor.onlineUser.usernamePlaceholder')"
          />
        </DataTableFilterField>
        <DataTableFilterField :label="$t('page.monitor.onlineUser.realName')">
          <Input
            v-model="filter.realName"
            :placeholder="$t('page.monitor.onlineUser.realNamePlaceholder')"
          />
        </DataTableFilterField>
        <DataTableFilterField :label="$t('page.monitor.onlineUser.loginIp')">
          <Input
            v-model="filter.loginIp"
            :placeholder="$t('page.monitor.onlineUser.loginIpPlaceholder')"
          />
        </DataTableFilterField>
        <template #actions="{ row }">
          <DataTableRowActions :actions="buildRowActions(row)" />
        </template>
      </DataTableView>
    </div>
  </Page>
</template>
