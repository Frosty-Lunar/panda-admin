<script lang="ts" setup>
import type { NotificationItem } from '@panda/layouts';

import { computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';

import { Notification } from '@panda/layouts';

import dayjs from 'dayjs';

import { useNotificationStore } from '#/store';
import { resolveNotificationLink } from '#/utils/notification-link';

defineOptions({ name: 'AppNotification' });

const router = useRouter();
const notificationStore = useNotificationStore();

/** 类型维度已下线：公告统一使用喇叭图标，不再按类型分色 */
const NOTIFICATION_ICON = { bg: '#1890ff', emoji: '📢' };

/** 将 NotificationItemVO 转换为 NotificationPopup 需要的 NotificationItem */
const mappedNotifications = computed<NotificationItem[]>(() =>
  notificationStore.items.map((item) => {
    const icon = NOTIFICATION_ICON;

    // 格式化日期：兼容时间戳（number/string）和常规日期字符串
    let formattedDate = item.date;
    if (item.date) {
      const parsedDate = Number.isNaN(Number(item.date))
        ? dayjs(item.date)
        : dayjs(Number(item.date));
      if (parsedDate.isValid()) {
        formattedDate = parsedDate.format('YYYY-MM-DD HH:mm:ss');
      }
    }

    // 将富文本 HTML 标签清洗为干净的纯文本，作为弹窗列表的简短预览摘要
    const cleanMessage = item.message
      ? item.message
          .replaceAll(/<[^>]*>/g, '')
          .replaceAll('&nbsp;', ' ')
          .replaceAll('&amp;', '&')
          .replaceAll('&lt;', '<')
          .replaceAll('&gt;', '>')
          .replaceAll(/\s+/g, ' ')
          .trim()
      : '';

    return {
      id: item.id,
      avatar: `data:image/svg+xml,${encodeURIComponent(buildAvatarSvg(icon.emoji, icon.bg))}`,
      date: formattedDate,
      isRead: item.isRead,
      message: cleanMessage,
      title: item.title,
      link: item.link,
      /** 附加业务字段，供 slot 或事件处理使用 */
      priority: item.priority,
    } as NotificationItem;
  }),
);

function buildAvatarSvg(emoji: string, bg: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" rx="20" fill="${bg}"/><text x="20" y="26" text-anchor="middle" font-size="18">${emoji}</text></svg>`;
}

function handleViewAll() {
  router.push('/notification-center');
}

function handleMakeAll() {
  notificationStore.handleMarkAllAsRead();
}

function handleClear() {
  notificationStore.handleClearAll();
}

function handleClick(item: NotificationItem) {
  const target = resolveNotificationLink(item.link);
  if (target?.kind === 'external') {
    globalThis.open(target.value, '_blank', 'noopener,noreferrer');
  } else if (target?.kind === 'internal') {
    void router.push(target.value);
  }
  // 点击后自动标记已读
  if (!item.isRead && item.id) {
    notificationStore.handleMarkAsRead(item.id as number);
  }
}

function handleRead(item: NotificationItem) {
  if (item.id) {
    notificationStore.handleMarkAsRead(item.id as number);
  }
}

function handleRemove(item: NotificationItem) {
  if (item.id) {
    notificationStore.handleRemove(item.id as number);
  }
}

onMounted(() => {
  notificationStore.initialize();
});

onUnmounted(() => {
  notificationStore.disconnectWs();
});
</script>

<template>
  <div
    class="app-notification"
    :class="{
      'has-urgent': notificationStore.items.some(
        (n) => n.priority === 'URGENT' && !n.isRead,
      ),
    }"
  >
    <Notification
      :dot="notificationStore.dotVisible"
      :notifications="mappedNotifications"
      @view-all="handleViewAll"
      @make-all="handleMakeAll"
      @clear="handleClear"
      @on-click="handleClick"
      @read="handleRead"
      @remove="handleRemove"
    />
    <!-- 紧急通知红色徽标 -->
    <span
      v-if="
        notificationStore.items.some(
          (n) => n.priority === 'URGENT' && !n.isRead,
        )
      "
      class="urgent-badge"
    ></span>
  </div>
</template>

<style scoped>
.app-notification {
  position: relative;
}

.urgent-badge {
  position: absolute;
  top: 2px;
  right: 2px;
  width: 8px;
  height: 8px;
  background-color: #ff4d4f;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.4;
  }
}
</style>
