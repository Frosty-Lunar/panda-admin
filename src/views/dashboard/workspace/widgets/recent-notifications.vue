<script lang="ts" setup>
import { computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';

import { PandaIcon } from '@panda/common-ui';

import { NOTIFICATION_DICT_TYPE } from '#/constants/notification-dict';
import { $t } from '#/locales';
import { useNotificationStore } from '#/store';
import { ensureDictsLoaded, getDictLabel } from '#/utils/dict';
import { notificationHtmlToText } from '#/utils/notification-content';

const notifStore = useNotificationStore();
const router = useRouter();

const PRIORITY_WEIGHT: Record<string, number> = {
  URGENT: 0,
  IMPORTANT: 1,
  NORMAL: 2,
};

/**
 * 收件箱流：最近公告（含已读）。未读优先 → 紧急优先 → 保持后端时间倒序。
 * 数据消费全局通知 store，布局层初始化 + WebSocket 推送实时更新。
 */
const notifications = computed(() =>
  notifStore.recent
    .toSorted((a, b) => {
      if (a.isRead !== b.isRead) {
        return a.isRead ? 1 : -1;
      }
      return (
        (PRIORITY_WEIGHT[a.priority] ?? 3) - (PRIORITY_WEIGHT[b.priority] ?? 3)
      );
    })
    .slice(0, 8),
);
const loading = computed(() => !notifStore.recentLoaded);

onMounted(() => {
  // 字典只影响优先级标签文案，与数据渲染并行加载，不阻塞首屏
  void ensureDictsLoaded([NOTIFICATION_DICT_TYPE.PRIORITY]).catch(() => {});
  // 收件箱要展示"最近公告"（含已读），与铃铛的未读流分开取数
  void notifStore.fetchRecent();
});

const priorityLabel = (priority: string) =>
  getDictLabel(NOTIFICATION_DICT_TYPE.PRIORITY, priority);

const PRIORITY_CLASS: Record<string, string> = {
  IMPORTANT:
    'border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  NORMAL: 'border-border/60 bg-muted/40 text-muted-foreground',
  URGENT: 'border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400',
};

const PRIORITY_ICON_CLASS: Record<string, string> = {
  IMPORTANT: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  NORMAL: 'bg-primary/10 text-primary',
  URGENT: 'bg-red-500/10 text-red-600 dark:text-red-400',
};

async function handleClick(id: number) {
  await notifStore.handleMarkAsRead(id);
  router.push('/notification-center').catch(() => {});
}
</script>

<template>
  <div>
    <div
      v-if="loading"
      class="rounded-md bg-muted/30 py-5 text-center text-sm text-muted-foreground"
    >
      {{ $t('page.notification.loading') }}
    </div>
    <div
      v-else-if="notifications.length === 0"
      class="rounded-md border border-dashed border-border/70 bg-muted/30 py-5 text-center text-sm text-muted-foreground"
    >
      {{ $t('page.notification.empty') }}
    </div>
    <div v-else class="divide-y divide-border/50">
      <div
        v-for="item in notifications"
        :key="item.id"
        class="group relative flex cursor-pointer items-center gap-2.5 py-2 pl-3 pr-1 transition-colors duration-150 hover:bg-primary/[0.04]"
        @click="handleClick(item.id)"
      >
        <!-- 未读竖条：收件箱式扫视的签名元素 -->
        <span
          v-if="!item.isRead"
          aria-hidden="true"
          class="absolute bottom-1.5 left-0 top-1.5 w-0.5 rounded-full bg-primary"
        ></span>
        <span
          class="flex size-7 shrink-0 items-center justify-center rounded"
          :class="
            PRIORITY_ICON_CLASS[item.priority] ?? PRIORITY_ICON_CLASS.NORMAL
          "
        >
          <PandaIcon icon="ion:megaphone-outline" class="size-3.5" />
        </span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span
              class="truncate text-[13px]"
              :class="
                item.isRead
                  ? 'text-foreground/70'
                  : 'font-semibold text-foreground'
              "
            >
              {{ item.title }}
            </span>
            <span
              v-if="item.priority !== 'NORMAL'"
              class="shrink-0 rounded border px-1.5 py-px text-[10px] font-medium"
              :class="PRIORITY_CLASS[item.priority]"
            >
              {{ priorityLabel(item.priority) }}
            </span>
          </div>
          <div
            v-if="item.message"
            class="mt-0.5 truncate text-[11px] text-muted-foreground/80"
          >
            {{ notificationHtmlToText(item.message) }}
          </div>
        </div>
        <span
          class="shrink-0 text-[11px] tabular-nums text-muted-foreground/60"
        >
          {{ item.date }}
        </span>
      </div>
    </div>
  </div>
</template>
