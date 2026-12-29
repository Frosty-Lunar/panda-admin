<script lang="ts" setup>
import type { NotificationListItem } from './data';

import type { NotificationApi } from '#/api/notification';

import { computed, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { Page } from '@panda/common-ui';
import { IconifyIcon } from '@panda/icons';

import {
  Button,
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationNext,
  PaginationPrevious,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@panda-core/shadcn-ui';

import { acknowledgeReceipt, pageMyNotifications } from '#/api/notification';
import { NOTIFICATION_DICT_TYPE } from '#/constants/notification-dict';
import { $t } from '#/locales';
import { useNotificationStore } from '#/store';
import { ensureDictsLoaded } from '#/utils/dict';
import { resolveNotificationLink } from '#/utils/notification-link';

import { toListItem } from './data';
import ChannelRail from './modules/channel-rail.vue';
import DetailDrawer from './modules/detail-drawer.vue';
import NotificationCard from './modules/notification-card.vue';

defineOptions({ name: 'NotificationCenter' });

const router = useRouter();
const notificationStore = useNotificationStore();

// ==================== 筛选状态 ====================

type PriorityFilter = 'all' | NotificationApi.NotificationPriority;
type ReadStatusFilter = 'all' | 'read' | 'unread';
type DeliveryFilter = 'all' | NotificationApi.NotificationChannel;

const activePriority = ref<PriorityFilter>('all');
const activeReadStatus = ref<ReadStatusFilter>('all');
const activeDelivery = ref<DeliveryFilter>('all');

const hasActiveFilters = computed(
  () =>
    activePriority.value !== 'all' ||
    activeReadStatus.value !== 'all' ||
    activeDelivery.value !== 'all',
);

// ==================== 分页状态 ====================

const pageNo = ref(1);
const pageSize = ref(10);
const PAGE_SIZES = [10, 20, 50];
const total = ref(0);
const loading = ref(false);
const records = ref<NotificationListItem[]>([]);

/** 统计就绪前不追踪未读增量,避免首屏加载被当成"新通知" */
const statsReady = ref(false);

/** 页面打开期间 WebSocket 推送的新通知数 */
const liveCount = ref(0);

// ==================== 详情抽屉状态 ====================

const drawerVisible = ref(false);
const drawerDetail = ref<NotificationListItem | null>(null);

const DAY_MS = 24 * 60 * 60 * 1000;

interface DateGroup {
  items: NotificationListItem[];
  key: string;
  label: string;
}

/** 当页内按「今天 / 昨天 / 更早」分组：收件箱式的时间结构，扫读定位更快 */
const visibleGroups = computed<DateGroup[]>(() => {
  const startOfToday = new Date().setHours(0, 0, 0, 0);
  const startOfYesterday = startOfToday - DAY_MS;
  const buckets = new Map<string, NotificationListItem[]>();
  for (const item of records.value) {
    let key = 'earlier';
    if (item.timestamp >= startOfToday) {
      key = 'today';
    } else if (item.timestamp >= startOfYesterday) {
      key = 'yesterday';
    }
    const list = buckets.get(key);
    if (list) {
      list.push(item);
    } else {
      buckets.set(key, [item]);
    }
  }
  return (
    [
      ['today', $t('page.notification.today')],
      ['yesterday', $t('page.notification.yesterday')],
      ['earlier', $t('page.notification.earlier')],
    ] as const
  )
    .filter(([key]) => buckets.has(key))
    .map(([key, label]) => ({ items: buckets.get(key) ?? [], key, label }));
});

/** 列表头部读状态切换：全部 / 未读 / 已读（最高频筛选，从侧栏上移） */
const readTabs = computed(
  () =>
    [
      { label: $t('page.notification.channelAll'), value: 'all' },
      { label: $t('page.notification.readStatusUnread'), value: 'unread' },
      { label: $t('page.notification.readStatusRead'), value: 'read' },
    ] as Array<{ label: string; value: ReadStatusFilter }>,
);

// ==================== 数据加载 ====================

async function fetchData() {
  loading.value = true;
  try {
    const result = await pageMyNotifications({
      pageNo: pageNo.value,
      pageSize: pageSize.value,
      priority:
        activePriority.value === 'all'
          ? undefined
          : (activePriority.value as NotificationApi.NotificationPriority),
      isRead:
        activeReadStatus.value === 'all'
          ? undefined
          : activeReadStatus.value === 'read',
      channel:
        activeDelivery.value === 'all' ? undefined : activeDelivery.value,
    });
    records.value = (result?.records ?? []).map((item) => toListItem(item));
    total.value = result?.total ?? 0;
  } finally {
    loading.value = false;
  }
}

function resetToFirstPageAndFetch() {
  pageNo.value = 1;
  fetchData();
}

// ==================== 筛选事件 ====================

function handlePriorityChange(value: PriorityFilter) {
  activePriority.value = value;
  resetToFirstPageAndFetch();
}

function handleReadStatusChange(value: ReadStatusFilter) {
  activeReadStatus.value = value;
  resetToFirstPageAndFetch();
}

function handleDeliveryChange(value: DeliveryFilter) {
  activeDelivery.value = value;
  resetToFirstPageAndFetch();
}

function handleClearFilters() {
  activePriority.value = 'all';
  activeReadStatus.value = 'all';
  activeDelivery.value = 'all';
  resetToFirstPageAndFetch();
}

function handlePageChange(page: number, size: number) {
  pageNo.value = page;
  pageSize.value = size;
  fetchData();
}

/** 分页条翻页：页大小沿用当前值 */
function handlePageTurn(page: number) {
  handlePageChange(page, pageSize.value);
}

/** 改页大小后回到第一页，避免停留在越界页 */
function handlePageSizeChange(size: unknown) {
  handlePageChange(1, Number(size));
}

// ==================== 操作 ====================

async function handleMarkAsRead(item: NotificationListItem) {
  // 复用 store.handleMarkAsRead：同时刷新铃铛弹窗中的同一条通知、未读数
  await notificationStore.handleMarkAsRead(item.id);
  item.isRead = true;
  item.readTime = toListItem({ ...item, isRead: true }).readTime;
}

async function handleRemove(item: NotificationListItem) {
  await notificationStore.handleRemove(item.id);
  // 本地移除以驱动 TransitionGroup 过渡，再静默刷新拿到最新总数
  records.value = records.value.filter((r) => r.id !== item.id);
  total.value = Math.max(0, total.value - 1);
  // 当前页删空后回退一页，避免停留在越界空页
  if (records.value.length === 0 && pageNo.value > 1) {
    pageNo.value -= 1;
  }
  void fetchData();
  void notificationStore.fetchStats();
}

async function handleMarkAllAsRead() {
  await notificationStore.handleMarkAllAsRead();
  fetchData();
  void notificationStore.fetchStats();
}

// ==================== 详情抽屉 ====================

async function handleView(item: NotificationListItem) {
  drawerDetail.value = item;
  drawerVisible.value = true;
  if (!item.isRead) {
    await handleMarkAsRead(item);
  }
}

/** 必读回执：确认后本地立即落回执时间，列表与抽屉同步更新 */
async function handleAcknowledge(item: NotificationListItem) {
  await acknowledgeReceipt(item.id);
  item.receiptTime = String(Date.now());
}

function handleOpenLink(link: string) {
  const target = resolveNotificationLink(link);
  if (target?.kind === 'external') {
    globalThis.open(target.value, '_blank', 'noopener,noreferrer');
  } else if (target?.kind === 'internal') {
    void router.push(target.value);
  }
}

// ==================== 摘要与实时推送 ====================

const summaryText = computed(() => {
  const unread = notificationStore.unreadCount;
  return unread > 0
    ? $t('page.notification.summaryUnread', {
        total: total.value,
        unread,
      })
    : $t('page.notification.summaryAll', { total: total.value });
});

/** 当前投递面的人类可读名称，让收件区标题说清"正在看哪个位置" */
const deliveryLabel = computed(() => {
  if (activeDelivery.value === 'all')
    return $t('page.notification.channelBoard');
  const code = activeDelivery.value;
  const key = {
    BOARD: 'page.notification.channelBoard',
    POPUP: 'page.notification.channelPopup',
  } as const;
  return $t(key[code]);
});

/** WebSocket 推送使未读数上升时,提示有新通知;点击即拉取 */
watch(
  () => notificationStore.unreadCount,
  (next, prev) => {
    if (!statsReady.value) return;
    const before = prev ?? 0;
    if (next > before) {
      liveCount.value += next - before;
    } else if (next < before) {
      liveCount.value = Math.min(liveCount.value, next);
    }
  },
);

function handleLiveRefresh() {
  liveCount.value = 0;
  resetToFirstPageAndFetch();
  void notificationStore.fetchStats();
}

// ==================== 初始化 ====================

onMounted(async () => {
  await ensureDictsLoaded([
    NOTIFICATION_DICT_TYPE.PRIORITY,
    NOTIFICATION_DICT_TYPE.READ_STATUS,
  ]);
  await Promise.all([fetchData(), notificationStore.fetchStats()]);
  statsReady.value = true;
});
</script>

<template>
  <Page>
    <div class="flex flex-col lg:h-full lg:min-h-0">
      <!-- 收件台面：一张卡片，左侧筛选抽屉 + 右侧公告列表 -->
      <div class="desk lg:min-h-0 lg:flex-1">
        <aside class="desk-rail">
          <ChannelRail
            :active-delivery="activeDelivery"
            :active-priority="activePriority"
            :disabled="notificationStore.unreadCount === 0"
            :unread-count="notificationStore.unreadCount"
            @delivery-change="handleDeliveryChange"
            @mark-all-read="handleMarkAllAsRead"
            @priority-change="handlePriorityChange"
          />
        </aside>

        <section class="desk-main">
          <header class="inbox-head">
            <div class="flex min-w-0 items-center gap-2.5">
              <span class="inbox-eyebrow hidden sm:inline">{{
                deliveryLabel
              }}</span>
              <div class="nc-tabs" role="tablist">
                <button
                  v-for="tab in readTabs"
                  :key="tab.value"
                  class="nc-tab"
                  :class="{ 'nc-tab--active': activeReadStatus === tab.value }"
                  type="button"
                  role="tab"
                  :aria-selected="activeReadStatus === tab.value"
                  @click="handleReadStatusChange(tab.value)"
                >
                  {{ tab.label }}
                  <span
                    v-if="
                      tab.value === 'unread' &&
                      notificationStore.unreadCount > 0
                    "
                    class="nc-tab-count"
                  >
                    {{ notificationStore.unreadCount }}
                  </span>
                </button>
              </div>
              <p class="inbox-summary hidden md:block">{{ summaryText }}</p>
            </div>
            <Transition name="nc-pill">
              <button
                v-if="liveCount > 0"
                class="flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20 dark:bg-primary/20 dark:hover:bg-primary/30"
                type="button"
                @click="handleLiveRefresh"
              >
                <span class="relative flex size-2">
                  <span
                    class="absolute inline-flex size-2 animate-ping rounded-full bg-primary opacity-75 motion-reduce:animate-none"
                  ></span>
                  <span
                    class="relative inline-flex size-2 rounded-full bg-primary"
                  ></span>
                </span>
                {{ $t('page.notification.newNotifications', { n: liveCount }) }}
              </button>
            </Transition>
          </header>

          <div class="inbox-body">
            <div v-if="loading && records.length === 0" class="inbox-state">
              {{ $t('page.notification.loading') }}
            </div>

            <div
              v-else-if="records.length === 0"
              class="inbox-state flex-col gap-3"
            >
              <span class="inbox-empty-icon">
                <IconifyIcon icon="lucide:inbox" class="size-5" />
              </span>
              <span>{{
                hasActiveFilters
                  ? $t('page.notification.filteredEmpty')
                  : $t('page.notification.empty')
              }}</span>
              <Button
                v-if="hasActiveFilters"
                size="sm"
                variant="outline"
                @click="handleClearFilters"
              >
                {{ $t('page.notification.clearFilters') }}
              </Button>
            </div>

            <div v-else class="relative flex flex-col">
              <div
                v-for="group in visibleGroups"
                :key="group.key"
                class="flex flex-col"
              >
                <div class="nc-group-label">{{ group.label }}</div>
                <TransitionGroup name="nc-list">
                  <NotificationCard
                    v-for="item in group.items"
                    :key="item.id"
                    :item="item"
                    class="border-b border-border/50 last:border-b-0"
                    @mark-read="handleMarkAsRead"
                    @remove="handleRemove"
                    @view="handleView"
                  />
                </TransitionGroup>
              </div>
            </div>
          </div>

          <footer v-if="records.length > 0" class="inbox-foot">
            <div class="flex min-w-0 flex-wrap items-center justify-end gap-2 text-sm">
              <span class="text-muted-foreground">共 {{ total }} 条</span>

              <Select
                :model-value="String(pageSize)"
                @update:model-value="handlePageSizeChange"
              >
                <SelectTrigger class="h-8 w-27 px-2 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="size in PAGE_SIZES"
                    :key="size"
                    :value="String(size)"
                  >
                    {{ size }} 条/页
                  </SelectItem>
                </SelectContent>
              </Select>

              <Pagination
                v-model:page="pageNo"
                :items-per-page="pageSize"
                :total="total"
                :sibling-count="1"
                show-edges
                class="mx-0 w-auto"
                @update:page="handlePageTurn"
              >
                <PaginationContent v-slot="{ items }" class="gap-1">
                  <PaginationFirst class="h-8 w-8 p-0" />
                  <PaginationPrevious class="h-8 px-2" />
                  <template v-for="(item, index) in items" :key="index">
                    <PaginationItem
                      v-if="item.type === 'page'"
                      :value="item.value"
                      :is-active="item.value === pageNo"
                      class="size-8"
                    >
                      {{ item.value }}
                    </PaginationItem>
                    <PaginationEllipsis v-else class="size-8" />
                  </template>
                  <PaginationNext class="h-8 px-2" />
                  <PaginationLast class="h-8 w-8 p-0" />
                </PaginationContent>
              </Pagination>
            </div>
          </footer>
        </section>
      </div>
    </div>

    <!-- 详情抽屉 -->
    <DetailDrawer
      v-model:visible="drawerVisible"
      :detail="drawerDetail"
      @acknowledge="handleAcknowledge"
      @open-link="handleOpenLink"
    />
  </Page>
</template>

<style scoped>
/* ── 收件台面：左抽屉 + 右列表，同一张卡片 ── */
.desk {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: hsl(var(--card, var(--background)));
  border: 1px solid hsl(var(--border) / 65%);
  border-radius: calc(var(--radius, 0.375rem) + 6px);
}

/* 左抽屉：浅一档底色 + 内嵌竖分隔，不再是独立浮卡 */
.desk-rail {
  flex: none;
  background: hsl(var(--muted) / 35%);
  border-bottom: 1px solid hsl(var(--border) / 55%);
}

.desk-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

@media (width >= 1024px) {
  .desk {
    flex-direction: row;
  }

  .desk-rail {
    width: 14rem;
    overflow-y: auto;
    border-right: 1px solid hsl(var(--border) / 55%);
    border-bottom: 0;
  }

  .desk-main {
    flex: 1 1 auto;
    min-height: 0;
  }
}

.inbox-head {
  display: flex;
  flex: none;
  gap: 0.5rem;
  align-items: center;
  justify-content: space-between;
  min-height: 2.5rem;
  padding: 0.5rem 1rem;
  border-bottom: 1px solid hsl(var(--border) / 55%);
}

/* 收件区标题沿用公文标签体系：小字号、全大写、宽字距 */
.inbox-eyebrow {
  font-size: 0.6875rem;
  font-weight: 600;
  color: hsl(var(--foreground) / 72%);
  text-transform: uppercase;
  letter-spacing: 0.14em;
}

/* ── 读状态 tabs：列表头部最高频筛选 ── */
.nc-tabs {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  background: hsl(var(--muted) / 45%);
  border: 1px solid hsl(var(--border) / 60%);
  border-radius: 999px;
}

.nc-tab {
  display: inline-flex;
  gap: 0.3125rem;
  align-items: center;
  height: 1.375rem;
  padding: 0 0.5rem;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 999px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.nc-tab--active {
  font-weight: 500;
  color: hsl(var(--primary));
  background: hsl(var(--card));
  box-shadow: 0 1px 2px hsl(215deg 30% 15% / 8%);
}

.nc-tab:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
  outline-offset: 1px;
}

.nc-tab-count {
  min-width: 1rem;
  padding: 0 0.25rem;
  font-size: 0.625rem;
  font-variant-numeric: tabular-nums;
  line-height: 1rem;
  color: hsl(var(--primary-foreground));
  text-align: center;
  background: hsl(var(--primary));
  border-radius: 999px;
}

/* ── 日期分组标签：收件箱式时间结构 ── */
.nc-group-label {
  padding: 0.625rem 0.75rem 0.25rem 1.25rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: hsl(var(--muted-foreground) / 80%);
  text-transform: uppercase;
  letter-spacing: 0.14em;
}

.inbox-summary {
  margin: 0;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--muted-foreground));
}

.inbox-summary::before {
  margin-right: 0.5rem;
  color: hsl(var(--border));
  content: '·';
}

.inbox-body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}

/* 桌面端收件卡撑满内容区：列表在卡内滚动，分页与头部保持固定 */
@media (width >= 1024px) {
  .inbox-body {
    overflow-y: auto;
  }
}

.inbox-foot {
  display: flex;
  flex: none;
  justify-content: flex-end;
  padding: 0.375rem 0.75rem 0.375rem 1rem;
  border-top: 1px solid hsl(var(--border) / 55%);
}

.inbox-state {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  padding: 3.5rem 1rem;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
}

.inbox-empty-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  color: hsl(var(--muted-foreground) / 60%);
  background: hsl(var(--accent) / 60%);
  border-radius: 999px;
}

/* 列表项离开/移动:父级 relative,离开项 absolute 才能让后续行平滑上移 */
.nc-list-leave-active {
  position: absolute;
  width: 100%;
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.nc-list-leave-to {
  opacity: 0;
  transform: translateX(16px);
}

.nc-list-move {
  transition: transform 240ms ease;
}

/* 实时药丸滑入 */
.nc-pill-enter-active,
.nc-pill-leave-active {
  transition:
    opacity 200ms ease,
    transform 200ms ease;
}

.nc-pill-enter-from,
.nc-pill-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (prefers-reduced-motion: reduce) {
  .nc-list-leave-active,
  .nc-list-move,
  .nc-pill-enter-active,
  .nc-pill-leave-active {
    transition: none;
  }
}
</style>
