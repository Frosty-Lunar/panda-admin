<script lang="ts" setup>
import type { SystemNotificationApi } from '#/api/system/notification';
import type {
  AppColumnDef,
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, h, reactive, ref } from 'vue';

import { useAccess } from '@panda/access';
import { alert, Page, usePandaDrawer } from '@panda/common-ui';

import {
  CircleCheckBig,
  InspectionPanel,
  Plus,
  SquarePen,
  Trash2,
  Undo2,
} from '@panda-core/icons';
import { Button, Input, message } from '@panda-core/shadcn-ui';

import {
  deleteNotification,
  getNotificationPage,
  getNotificationReceiptStats,
  updateNotificationStatus,
} from '#/api/system/notification';
import {
  createAdvancedQuery,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  normalizeAdvancedQuery,
  StatusBadge,
  useServerDataTable,
} from '#/components/data-table';
import ChannelGlyph from '#/components/notification-channel/channel-glyph.vue';
import { confirm } from '#/composables/use-confirm';
import { toChannelString } from '#/constants/notification-channel';
import { $t } from '#/locales';
import { ensureDictsLoaded } from '#/utils/dict';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import {
  getPriorityDotColor,
  getPriorityText,
  getStatusText,
  getTargetTypeText,
  NOTIFICATION_FORM_DICT_TYPES,
} from './data';
import NotificationForm from './modules/form.vue';

const PC = SYSTEM_PERMISSION_CODES.notification;
const { hasAccessByCodes } = useAccess();

interface NotificationFilter {
  advancedQuery: DataTableAdvancedQuery;
  title: string;
}

function createDefaultFilter(): NotificationFilter {
  return { advancedQuery: createAdvancedQuery([]), title: '' };
}

const filter = reactive<NotificationFilter>(createDefaultFilter());
const queryMode = ref<'advanced' | 'basic'>('basic');
const NOTIFICATION_PAGE_KEY = 'system-notification';

const basicQueryFields = computed(() => [
  {
    key: 'title',
    label: $t('page.system.notification.title'),
    defaultVisible: true,
  },
]);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  { key: 'title', label: $t('page.system.notification.title'), type: 'text' },
  {
    key: 'category',
    label: $t('page.system.notification.category'),
    type: 'text',
  },
  {
    key: 'priority',
    label: $t('page.system.notification.priority'),
    type: 'text',
  },
  {
    key: 'targetType',
    label: $t('page.system.notification.targetType'),
    type: 'text',
  },
  {
    key: 'status',
    label: $t('page.system.notification.status'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
  {
    key: 'createTime',
    label: $t('page.system.notification.createTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

const canAdd = computed(() => hasAccessByCodes([PC.add]));

const [FormDrawer, formDrawerApi] = usePandaDrawer({
  connectedComponent: NotificationForm,
  destroyOnClose: true,
});

type StatusTone = 'danger' | 'info' | 'muted' | 'success' | 'warning';

/** 状态胶囊的语义色：草稿灰、已发布绿、定时蓝、过期琥珀、撤回红 */
function statusTone(status?: number): StatusTone {
  if (status === 1) return 'success';
  if (status === 2) return 'danger';
  if (status === 3) return 'info';
  if (status === 4) return 'warning';
  return 'muted';
}

const columns = computed<AppColumnDef<SystemNotificationApi.Notification>[]>(
  () => [
    {
      accessorKey: 'title',
      id: 'title',
      size: 220,
      enableSorting: false,
      meta: { title: $t('page.system.notification.title') },
      header: () => $t('page.system.notification.title'),
      cell: ({ row }: any) =>
        h(
          'span',
          { class: 'truncate font-medium text-foreground' },
          row.original.title || '-',
        ),
    },
    {
      accessorKey: 'priority',
      id: 'priority',
      size: 110,
      enableSorting: false,
      meta: { title: $t('page.system.notification.priority') },
      header: () => $t('page.system.notification.priority'),
      cell: ({ row }: any) => {
        const color = getPriorityDotColor(row.original.priority);
        return h(
          'span',
          {
            class:
              'inline-flex max-w-full items-center gap-1.5 text-foreground/80',
          },
          [
            color
              ? h('i', {
                  class: 'inline-block size-1.5 shrink-0 rounded-full',
                  style: { backgroundColor: color },
                })
              : null,
            h(
              'span',
              { class: 'truncate' },
              getPriorityText(row.original.priority),
            ),
          ],
        );
      },
    },
    {
      accessorKey: 'targetType',
      id: 'targetType',
      size: 110,
      enableSorting: false,
      meta: { title: $t('page.system.notification.targetType') },
      header: () => $t('page.system.notification.targetType'),
      cell: ({ row }: any) =>
        h(
          'span',
          { class: 'truncate text-muted-foreground' },
          getTargetTypeText(row.original.targetType),
        ),
    },
    {
      accessorKey: 'deliverChannels',
      id: 'channels',
      size: 200,
      enableSorting: false,
      meta: { title: $t('page.system.notification.channels') },
      header: () => $t('page.system.notification.channels'),
      cell: ({ row }: any) =>
        h(ChannelGlyph, {
          channels: toChannelString(row.original.deliverChannels),
        }),
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 110,
      enableSorting: false,
      meta: { title: $t('page.system.notification.status') },
      header: () => $t('page.system.notification.status'),
      cell: ({ row }: any) =>
        h(StatusBadge, { tone: statusTone(row.original.status) }, () =>
          getStatusText(row.original.status),
        ),
    },
    {
      accessorKey: 'createTime',
      id: 'createTime',
      size: 170,
      enableSorting: false,
      meta: { title: $t('page.system.notification.createTime') },
      header: () => $t('page.system.notification.createTime'),
      cell: ({ row }: any) =>
        h(
          'span',
          { class: 'truncate text-muted-foreground tabular-nums' },
          row.original.createTime ?? '-',
        ),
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

const tableState = useServerDataTable<SystemNotificationApi.Notification>({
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
    const result = await getNotificationPage({
      ...(advancedQuery ? { advancedQuery } : {}),
      pageNo,
      pageSize,
      title: filter.title || undefined,
    } as Parameters<typeof getNotificationPage>[0]);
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

function onRefresh() {
  void tableState.refresh();
}

async function handleCreate() {
  await ensureDictsLoaded([...NOTIFICATION_FORM_DICT_TYPES]);
  formDrawerApi.setData(null).open();
}

async function handleEdit(row: SystemNotificationApi.Notification) {
  if (!row.id) return;
  await ensureDictsLoaded([...NOTIFICATION_FORM_DICT_TYPES]);
  formDrawerApi.setData({ id: row.id }).open();
}

/** 危险/不可逆操作统一走确认框，确认文案沿用原来的 popConfirm 文本 */
async function handleDelete(row: SystemNotificationApi.Notification) {
  if (!row.id) return;
  const ok = await confirm({
    danger: true,
    description: $t('page.system.notification.deleteConfirm'),
    title: $t('page.system.notification.delete'),
  });
  if (!ok) return;
  await deleteNotification(row.id);
  message.success($t('page.system.notification.deleteSuccess'));
  onRefresh();
}

async function handleWithdraw(row: SystemNotificationApi.Notification) {
  if (!row.id) return;
  const ok = await confirm({
    description: $t('page.system.notification.withdrawConfirm'),
    title: $t('page.system.notification.withdraw'),
  });
  if (!ok) return;
  await updateNotificationStatus(row.id, 2);
  message.success($t('page.system.notification.withdrawSuccess'));
  onRefresh();
}

async function handlePublish(row: SystemNotificationApi.Notification) {
  if (!row.id) return;
  const ok = await confirm({
    description: $t('page.system.notification.publishConfirm'),
    title: $t('page.system.notification.publish'),
  });
  if (!ok) return;
  await updateNotificationStatus(row.id, 1);
  message.success($t('page.system.notification.publishSuccess'));
  onRefresh();
}

/** 回执统计：应回执人数按受众规则实时计算，已回执人数取用户明细表 */
async function handleReceiptStats(row: SystemNotificationApi.Notification) {
  if (!row.id) return;
  const stats = await getNotificationReceiptStats(row.id);
  // 提示框只有「知道了」，用户按 Esc 或点遮罩关闭时 alert 会 reject，这里吞掉
  void alert({
    content: $t('page.system.notification.receiptStatsContent', {
      audience: stats.audienceCount ?? 0,
      receipt: stats.receiptCount ?? 0,
      percent:
        stats.audienceCount && stats.audienceCount > 0
          ? Math.round(((stats.receiptCount ?? 0) / stats.audienceCount) * 100)
          : 0,
    }),
    title: $t('page.system.notification.receiptStatsTitle'),
  }).catch(() => {});
}

/** 行操作：高频操作直接展示，回执统计与删除收进「更多」 */
function buildRowActions(row: SystemNotificationApi.Notification): RowAction[] {
  return [
    {
      hidden: !hasAccessByCodes([PC.update, PC.find]),
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.notification.edit'),
      onClick: () => void handleEdit(row),
    },
    {
      hidden:
        !hasAccessByCodes([PC.update]) || ![0, 2, 3].includes(row.status ?? -1),
      icon: CircleCheckBig,
      key: 'publish',
      label: $t('page.system.notification.publish'),
      onClick: () => void handlePublish(row),
    },
    {
      hidden: !hasAccessByCodes([PC.update]) || row.status !== 1,
      icon: Undo2,
      key: 'withdraw',
      label: $t('page.system.notification.withdraw'),
      onClick: () => void handleWithdraw(row),
    },
    {
      hidden: !hasAccessByCodes([PC.query]) || row.readRequired !== 2,
      icon: InspectionPanel,
      key: 'receiptStats',
      label: $t('page.system.notification.receiptStats'),
      overflow: true,
      separator: true,
      onClick: () => void handleReceiptStats(row),
    },
    {
      danger: true,
      hidden: !hasAccessByCodes([PC.delete]),
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.notification.delete'),
      overflow: true,
      separator: true,
      onClick: () => void handleDelete(row),
    },
  ];
}

void ensureDictsLoaded([...NOTIFICATION_FORM_DICT_TYPES]);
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
      :page-key="NOTIFICATION_PAGE_KEY"
      :table="table"
      :total="tableState.total.value"
      empty-text="暂无通知"
      @refresh="onRefresh"
      @reset="handleReset"
      @search="handleSearch"
    >
      <DataTableFilterField :label="$t('page.system.notification.title')">
        <Input
          v-model="filter.title"
          :placeholder="$t('page.system.notification.titlePlaceholder')"
        />
      </DataTableFilterField>

      <template #toolbar-actions>
        <Button v-if="canAdd" size="sm" type="button" @click="handleCreate">
          <Plus class="size-4" />
          {{ $t('page.system.notification.add') }}
        </Button>
      </template>
      <template #actions="{ row }">
        <DataTableRowActions :actions="buildRowActions(row)" />
      </template>
    </DataTableView>
  </Page>
</template>
