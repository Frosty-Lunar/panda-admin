import type { NotificationApi } from '#/api/notification';
import type { WsHeartbeat } from '#/composables/use-ws-heartbeat';

import { useAppConfig } from '@panda/hooks';
import { useAccessStore } from '@panda/stores';

import { acceptHMRUpdate, defineStore } from 'pinia';

import {
  clearAllNotifications,
  getMyNotifications,
  getMyStats,
  markAllAsRead,
  markAsRead,
  removeNotification,
} from '#/api/notification';
import { createWsHeartbeat } from '#/composables/use-ws-heartbeat';

const WS_RECONNECT_MAX_ATTEMPTS = 3;
const WS_RECONNECT_BASE_DELAY = 1000;
const WS_RECONNECT_MAX_DELAY = 30_000;
const POLLING_INTERVAL = 60_000;

// 非响应式私有变量，不放入 Pinia state（避免序列化/持久化问题）
let ws: null | WebSocket = null;
let reconnectAttempts = 0;
let reconnectTimer: null | ReturnType<typeof setTimeout> = null;
let isFallbackPolling = false;
let isManualClosing = false;
let pollTimer: null | ReturnType<typeof setInterval> = null;
let visibilityHandler: (() => void) | null = null;
let heartbeat: null | WsHeartbeat = null;

interface NotificationState {
  items: NotificationApi.NotificationItemVO[];
  /** 首次拉取是否完成（工作台等消费方区分「加载中」与「确实为空」） */
  loaded: boolean;
  /** 最近公告流（含已读）：工作台收件箱用它，避免"全部读完=空箱" */
  recent: NotificationApi.NotificationItemVO[];
  recentLoaded: boolean;
  unreadCount: number;
  wsConnected: boolean;
}

export const useNotificationStore = defineStore('app-notification', {
  state: (): NotificationState => ({
    items: [],
    loaded: false,
    recent: [],
    recentLoaded: false,
    unreadCount: 0,
    wsConnected: false,
  }),

  getters: {
    dotVisible: (state) => state.unreadCount > 0,
  },

  actions: {
    // ==================== 数据拉取 ====================

    async fetchNotifications() {
      try {
        const data = await getMyNotifications({ onlyUnread: true, limit: 20 });
        this.items = data ?? [];
      } finally {
        this.loaded = true;
      }
    },

    /**
     * 最近公告流（含已读），供工作台收件箱使用。
     * 与铃铛的未读流（items）分开：读完之后收件箱不该变空。
     */
    async fetchRecent() {
      try {
        const data = await getMyNotifications({ limit: 20 });
        this.recent = data ?? [];
      } finally {
        this.recentLoaded = true;
      }
    },

    /** 未读总数（取代多次 unread-count + 前端聚合） */
    async fetchStats() {
      const result = await getMyStats();
      this.unreadCount = result?.unreadCount ?? 0;
    },

    // ==================== 用户操作 ====================

    async handleMarkAsRead(id: NotificationApi.Id) {
      const target = this.items.find((n) => n.id === id);
      const recentTarget = this.recent.find((n) => n.id === id);
      await markAsRead(id);
      if (target && !target.isRead) {
        target.isRead = true;
      }
      if (recentTarget && !recentTarget.isRead) {
        recentTarget.isRead = true;
      }
      // 统一从后端重新拉取最新的真实统计数据，保障任何场景下的强一致性
      await this.fetchStats();
    },

    async handleMarkAllAsRead() {
      await markAllAsRead();
      this.items.forEach((n) => (n.isRead = true));
      this.recent.forEach((n) => (n.isRead = true));
      // 统一从后端重新拉取最新的真实统计数据，保障任何场景下的强一致性
      await this.fetchStats();
    },

    async handleRemove(id: NotificationApi.Id) {
      await removeNotification(id);
      this.items = this.items.filter((n) => n.id !== id);
      this.recent = this.recent.filter((n) => n.id !== id);
      // 统一从后端重新拉取最新的真实统计数据，保障任何场景下的强一致性
      await this.fetchStats();
    },

    async handleClearAll() {
      await clearAllNotifications();
      this.items = [];
      this.recent = [];
      // 统一从后端重新拉取最新的真实统计数据，保障任何场景下的强一致性
      await this.fetchStats();
    },

    // ==================== WebSocket ====================

    connectWs() {
      const wsUrl = buildWsUrl();
      if (!wsUrl) {
        this.cleanupWebSocket();
        stopPolling();
        return;
      }

      this.cleanupWebSocket(false);
      stopPolling();
      isFallbackPolling = false;
      isManualClosing = false;

      try {
        ws = new WebSocket(wsUrl);
      } catch {
        this.scheduleReconnect();
        return;
      }

      const currentWs = ws;

      ws.addEventListener('open', () => {
        const token = useAccessStore().accessToken;
        if (!token) {
          currentWs.close();
          return;
        }
        currentWs.send(JSON.stringify({ type: 'AUTH', token }));
      });

      ws.addEventListener('message', (event: MessageEvent) => {
        heartbeat?.markAlive();
        try {
          const data = JSON.parse(event.data as string);
          this.handleWsMessage(data);
        } catch {
          // 忽略解析失败的消息
        }
      });

      ws.addEventListener('close', () => {
        this.wsConnected = false;
        if (ws === currentWs) {
          ws = null;
        }
        if (!isManualClosing && ws === null) {
          this.scheduleReconnect();
        }
      });

      ws.addEventListener('error', () => {
        this.wsConnected = false;
      });

      heartbeat = createWsHeartbeat({
        sendPing: () => {
          if (currentWs.readyState === WebSocket.OPEN) {
            currentWs.send('ping');
          }
        },
        onStale: () => {
          // 判定假死:主动关闭触发 close 事件,走既有重连/降级流程
          currentWs.close();
        },
      });
      heartbeat.start();
    },

    disconnectWs() {
      this.cleanupWebSocket();
      stopPolling();
      isFallbackPolling = false;
      if (visibilityHandler) {
        document.removeEventListener('visibilitychange', visibilityHandler);
        visibilityHandler = null;
      }
    },

    handleWsMessage(data: Record<string, any>) {
      const type = data.type as string;

      if (type === 'AUTHENTICATED') {
        reconnectAttempts = 0;
        this.wsConnected = true;
      } else if (type === 'NEW_NOTIFICATION') {
        const notification = data.notification as
          | NotificationApi.NotificationItemVO
          | undefined;
        if (notification) {
          this.items.unshift(notification);
          if (!this.recent.some((n) => n.id === notification.id)) {
            this.recent.unshift(notification);
          }
          if (!notification.isRead) {
            this.unreadCount += 1;
          }
        }
      } else if (type === 'UNREAD_COUNT') {
        this.unreadCount = data.count ?? 0;
      }
    },

    // ==================== 初始化 ====================

    async initialize() {
      const accessStore = useAccessStore();
      if (!accessStore.accessToken) {
        this.disconnectWs();
        return;
      }

      await Promise.all([this.fetchNotifications(), this.fetchStats()]);
      this.connectWs();
      this.setupVisibilityListener();
    },

    // ==================== 内部方法 ====================

    scheduleReconnect() {
      const accessStore = useAccessStore();
      if (!accessStore.accessToken || isManualClosing) {
        return;
      }

      if (reconnectAttempts >= WS_RECONNECT_MAX_ATTEMPTS) {
        this.fallbackToPolling();
        return;
      }

      const delay = Math.min(
        WS_RECONNECT_BASE_DELAY * 2 ** reconnectAttempts,
        WS_RECONNECT_MAX_DELAY,
      );
      reconnectAttempts++;

      reconnectTimer = setTimeout(() => {
        const latestAccessStore = useAccessStore();
        if (latestAccessStore.accessToken && !isManualClosing) {
          this.connectWs();
        }
      }, delay);
    },

    cleanupWebSocket(manualClosing = true) {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      isManualClosing = manualClosing;
      heartbeat?.stop();
      heartbeat = null;
      if (ws) {
        ws.close();
        ws = null;
      }
      this.wsConnected = false;
    },

    fallbackToPolling() {
      if (isFallbackPolling) return;
      isFallbackPolling = true;
      this.cleanupWebSocket();
      startPolling(this);
    },

    setupVisibilityListener() {
      if (visibilityHandler) {
        return;
      }

      visibilityHandler = () => {
        if (document.visibilityState === 'visible') {
          const accessStore = useAccessStore();
          if (!accessStore.accessToken) {
            this.disconnectWs();
            return;
          }
          void Promise.all([this.fetchNotifications(), this.fetchStats()]);
        }
      };
      document.addEventListener('visibilitychange', visibilityHandler);
    },
  },
});

// ==================== 模块级工具函数 ====================

function buildWsUrl(): null | string {
  if (!useAccessStore().accessToken) {
    return null;
  }

  const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);
  const protocol = globalThis.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const url = new URL(apiURL, globalThis.location.origin);
  return `${protocol}//${url.host}/ws/notification`;
}

function startPolling(store: ReturnType<typeof useNotificationStore>) {
  stopPolling();
  pollTimer = setInterval(async () => {
    await Promise.all([store.fetchNotifications(), store.fetchStats()]);
  }, POLLING_INTERVAL);
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

// 解决热更新问题
const hot = import.meta.hot;
if (hot) {
  hot.accept(acceptHMRUpdate(useNotificationStore, hot));
}
