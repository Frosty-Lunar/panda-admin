import type { SystemMonitorApi, SystemProcessApi } from '#/api/monitor/system';
import type { WsHeartbeat } from '#/composables/use-ws-heartbeat';

import { computed, onUnmounted, ref, watch } from 'vue';

import { useAppConfig } from '@panda/hooks';
import { useAccessStore } from '@panda/stores';

import { getSystemMonitorSummary } from '#/api/monitor/system';
import { createWsHeartbeat } from '#/composables/use-ws-heartbeat';

const HISTORY_MAX = 30;
const WS_RECONNECT_MAX_ATTEMPTS = 3;
const WS_RECONNECT_BASE_DELAY = 1000;
const WS_RECONNECT_MAX_DELAY = 30_000;

export function formatBytes(bytes?: number): string {
  if (bytes === undefined || bytes === null) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1_073_741_824) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  return `${(bytes / 1_073_741_824).toFixed(2)} GB`;
}

export function formatUptime(ms?: number): string {
  if (!ms) return '-';
  const seconds = Math.floor(ms / 1000);
  const days = Math.floor(seconds / 86_400);
  const hours = Math.floor((seconds % 86_400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(' ');
}

export function formatPercent(value?: number): string {
  if (value === undefined || value === null) return '-';
  return `${Math.round(value)}%`;
}

export function formatMetricCount(value?: number): string {
  if (value === undefined || value === null) return '-';
  return Math.round(value).toLocaleString();
}

export function formatMetricMillis(value?: number): string {
  if (value === undefined || value === null) return '-';
  if (value < 1000) return `${Math.round(value)}ms`;
  return `${(value / 1000).toFixed(2)}s`;
}

export function useMonitorData() {
  const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

  const summary = ref<null | SystemMonitorApi.Summary>(null);
  const processes = ref<SystemProcessApi.Process[]>([]);
  const loading = ref(false);
  const autoRefresh = ref(true);
  const refreshInterval = ref(5000);

  const cpuHistory = ref<number[]>([]);
  const memoryHistory = ref<number[]>([]);
  const jvmHistory = ref<number[]>([]);
  const diskHistory = ref<number[]>([]);
  const httpRequestHistory = ref<number[]>([]);
  const httpErrorHistory = ref<number[]>([]);
  const httpAvgDurationHistory = ref<number[]>([]);
  const timeLabels = ref<string[]>([]);

  // WebSocket 状态
  let ws: null | WebSocket = null;
  let wsAuthenticated = false;
  let reconnectAttempts = 0;
  let reconnectTimer: null | ReturnType<typeof setTimeout> = null;
  let isFallbackPolling = false;
  let wsHandlers: null | { onClose: () => void; onError: () => void } = null;
  let heartbeat: null | WsHeartbeat = null;

  // HTTP 轮询降级
  let pollTimer: null | ReturnType<typeof setInterval> = null;

  function pushHistory(data?: null | SystemMonitorApi.Summary) {
    const now = new Date();
    const label = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    const perf = data?.performance;
    const app = data?.application;
    const overview = data?.overview;

    // Host memory only — never fall back to JVM heap %.
    const hostMemory = perf?.memoryUsage ?? overview?.memoryUsage ?? 0;
    const jvmMemory =
      app?.jvmHeapUsage ??
      (overview?.jvmMemoryUsedBytes && overview?.jvmMemoryMaxBytes
        ? (overview.jvmMemoryUsedBytes / overview.jvmMemoryMaxBytes) * 100
        : 0);

    cpuHistory.value = [...cpuHistory.value, perf?.cpuUsage ?? 0].slice(
      -HISTORY_MAX,
    );
    memoryHistory.value = [...memoryHistory.value, hostMemory].slice(
      -HISTORY_MAX,
    );
    jvmHistory.value = [...jvmHistory.value, jvmMemory].slice(-HISTORY_MAX);
    diskHistory.value = [...diskHistory.value, perf?.diskUsage ?? 0].slice(
      -HISTORY_MAX,
    );
    httpRequestHistory.value = [
      ...httpRequestHistory.value,
      app?.httpRequestCount ?? 0,
    ].slice(-HISTORY_MAX);
    httpErrorHistory.value = [
      ...httpErrorHistory.value,
      app?.httpErrorCount ?? 0,
    ].slice(-HISTORY_MAX);
    httpAvgDurationHistory.value = [
      ...httpAvgDurationHistory.value,
      app?.httpAvgDurationMillis ?? 0,
    ].slice(-HISTORY_MAX);
    timeLabels.value = [...timeLabels.value, label].slice(-HISTORY_MAX);
  }

  async function fetchSummary() {
    loading.value = true;
    try {
      const data = await getSystemMonitorSummary();
      summary.value = data;
      pushHistory(data);
    } finally {
      loading.value = false;
    }
  }

  // ==================== WebSocket ====================

  function buildWsUrl(): null | string {
    if (!useAccessStore().accessToken) {
      return null;
    }
    const protocol = globalThis.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = new URL(apiURL, globalThis.location.origin);
    return `${protocol}//${url.host}/ws/monitor`;
  }

  function connectWebSocket() {
    if (!autoRefresh.value) return;

    const wsUrl = buildWsUrl();
    if (!wsUrl) {
      fallbackToPolling();
      return;
    }
    cleanupWebSocket();

    try {
      ws = new WebSocket(wsUrl);
    } catch {
      handleWsError();
      return;
    }

    const onClose = () => {
      if (autoRefresh.value && !isFallbackPolling) {
        scheduleReconnect();
      }
    };

    const onError = () => {
      handleWsError();
    };

    wsHandlers = { onClose, onError };

    ws.addEventListener('open', () => {
      const token = useAccessStore().accessToken;
      if (!token) {
        ws?.close();
        return;
      }
      wsAuthenticated = false;
      ws?.send(JSON.stringify({ type: 'AUTH', token }));
    });

    ws.addEventListener('message', (event: MessageEvent) => {
      heartbeat?.markAlive();
      try {
        const data = JSON.parse(event.data as string);
        if (data.type === 'AUTHENTICATED') {
          wsAuthenticated = true;
          reconnectAttempts = 0;
          subscribeSystem();
          return;
        }
        if (data.type === 'SNAPSHOT' && data.topic === 'system') {
          // HTTP polling still owns the full summary; system WS carries the shared process inventory.
          processes.value = data.data?.processes ?? [];
        }
      } catch {
        // 忽略解析失败的消息
      }
    });

    ws.addEventListener('close', onClose);
    ws.addEventListener('error', onError);

    heartbeat = createWsHeartbeat({
      sendPing: () => {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send('ping');
        }
      },
      onStale: () => {
        // 判定假死:主动关闭触发 close 事件,走既有重连/降级流程
        ws?.close();
      },
    });
    heartbeat.start();
  }

  function sendInterval() {
    if (wsAuthenticated && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'SET_INTERVAL',
          interval: refreshInterval.value,
          topic: 'system',
        }),
      );
    }
  }

  function subscribeSystem() {
    if (wsAuthenticated && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'SUBSCRIBE',
          topic: 'system',
          interval: refreshInterval.value,
        }),
      );
    }
  }

  function scheduleReconnect() {
    // Browsers typically emit both error and close for one failed connection.
    // Keep a single pending retry so those paired events cannot create parallel sockets.
    if (reconnectTimer) return;
    if (reconnectAttempts >= WS_RECONNECT_MAX_ATTEMPTS) {
      fallbackToPolling();
      return;
    }

    const delay = Math.min(
      WS_RECONNECT_BASE_DELAY * 2 ** reconnectAttempts,
      WS_RECONNECT_MAX_DELAY,
    );
    reconnectAttempts++;

    reconnectTimer = setTimeout(() => {
      connectWebSocket();
    }, delay);
  }

  function handleWsError() {
    if (reconnectAttempts < WS_RECONNECT_MAX_ATTEMPTS) {
      scheduleReconnect();
    } else {
      fallbackToPolling();
    }
  }

  function cleanupWebSocket() {
    if (ws && ws.readyState === WebSocket.OPEN && wsAuthenticated) {
      try {
        ws.send(
          JSON.stringify({
            type: 'UNSUBSCRIBE',
            topic: 'system',
          }),
        );
      } catch {
        // best-effort send; avoid reconnect side effects.
      }
    }
    wsAuthenticated = false;
    heartbeat?.stop();
    heartbeat = null;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (ws) {
      if (wsHandlers) {
        ws.removeEventListener('close', wsHandlers.onClose);
        ws.removeEventListener('error', wsHandlers.onError);
        wsHandlers = null;
      }
      ws.close();
      ws = null;
    }
  }

  // ==================== HTTP 轮询降级 ====================

  function fallbackToPolling() {
    if (isFallbackPolling) return;
    isFallbackPolling = true;
    cleanupWebSocket();
    startPolling();
  }

  function startPolling() {
    stopPolling();
    if (autoRefresh.value) {
      // 轮询后端聚合摘要接口：宿主清点与运行指标已在服务端单点组装。
      pollTimer = setInterval(fetchSummary, refreshInterval.value);
    }
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  // ==================== 生命周期管理 ====================

  function start() {
    // 统一轮询后端聚合摘要（宿主 + 运行指标同源）；WebSocket 仅用于进程清单推送。
    startPolling();
    if (!isFallbackPolling) {
      connectWebSocket();
    }
  }

  function stop() {
    cleanupWebSocket();
    stopPolling();
  }

  // 切换自动刷新
  watch(autoRefresh, (val) => {
    val ? start() : stop();
  });

  // 切换刷新间隔
  watch(refreshInterval, () => {
    if (autoRefresh.value) {
      startPolling();
    }
    if (!isFallbackPolling && ws && ws.readyState === WebSocket.OPEN) {
      sendInterval();
    } else if (autoRefresh.value && !isFallbackPolling) {
      connectWebSocket();
    }
  });

  // 初始化请求失败时仍启动自动刷新，避免一次瞬时网络错误使页面永久停止更新。
  void fetchSummary()
    .catch(() => undefined)
    .then(() => {
      if (autoRefresh.value) start();
    });

  onUnmounted(stop);

  // ==================== 计算属性 ====================

  const cpuUsage = computed(() => summary.value?.performance?.cpuUsage ?? 0);
  // Host memory only.
  const memoryUsage = computed(
    () =>
      summary.value?.performance?.memoryUsage ??
      summary.value?.overview?.memoryUsage ??
      0,
  );
  const diskUsage = computed(() => summary.value?.performance?.diskUsage ?? 0);
  const jvmMemoryUsage = computed(() => {
    const app = summary.value?.application;
    if (app?.jvmHeapUsage !== undefined && app?.jvmHeapUsage !== null) {
      return app.jvmHeapUsage;
    }
    const overview = summary.value?.overview;
    if (!overview?.jvmMemoryMaxBytes) return 0;
    return (
      ((overview.jvmMemoryUsedBytes ?? 0) / overview.jvmMemoryMaxBytes) * 100
    );
  });

  const httpRequestCount = computed(
    () => summary.value?.application?.httpRequestCount ?? 0,
  );
  const httpErrorCount = computed(
    () => summary.value?.application?.httpErrorCount ?? 0,
  );
  const httpAvgDurationMillis = computed(
    () => summary.value?.application?.httpAvgDurationMillis ?? 0,
  );
  const httpErrorRate = computed(() => {
    const total = httpRequestCount.value;
    if (!total) return 0;
    return Math.round((httpErrorCount.value / total) * 10_000) / 100;
  });

  return {
    summary,
    processes,
    loading,
    autoRefresh,
    refreshInterval,
    cpuUsage,
    memoryUsage,
    diskUsage,
    jvmMemoryUsage,
    httpRequestCount,
    httpErrorCount,
    httpAvgDurationMillis,
    httpErrorRate,
    cpuHistory,
    memoryHistory,
    jvmHistory,
    diskHistory,
    httpRequestHistory,
    httpErrorHistory,
    httpAvgDurationHistory,
    timeLabels,
    fetchSummary,
  };
}
