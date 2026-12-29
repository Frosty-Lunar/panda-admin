import type { CacheMonitorApi } from '#/api/monitor/cache';
import type { WsHeartbeat } from '#/composables/use-ws-heartbeat';

import { onMounted, onUnmounted, ref } from 'vue';

import { useAppConfig } from '@panda/hooks';
import { useAccessStore } from '@panda/stores';

import { message } from '@panda-core/shadcn-ui';

import {
  clearAllCache,
  clearByPattern,
  clearCache,
  deleteKeys,
  getCacheConfig,
  getCacheHealth,
  getCacheOverview,
  getCacheSnapshot,
  getCacheStats,
  getKeyDetail,
  getKeysByPattern,
} from '#/api/monitor/cache';
import { createWsHeartbeat } from '#/composables/use-ws-heartbeat';
import { $t } from '#/locales';

const DEFAULT_KEY_PATTERN = '*';
const DEFAULT_INTERVAL_MS = 30_000;
const MIN_INTERVAL_MS = 1000;
const MAX_INTERVAL_MS = 60_000;
const WS_RECONNECT_MAX_ATTEMPTS = 3;
const WS_RECONNECT_BASE_DELAY_MS = 1000;
const WS_RECONNECT_MAX_DELAY_MS = 30_000;
const WS_RECOVERY_DELAY_MS = 30_000;

type Timer = ReturnType<typeof setInterval>;

type SocketHandlers = {
  close: () => void;
  error: () => void;
  message: (event: MessageEvent) => void;
  open: () => void;
};

function createUnavailableCapability(): CacheMonitorApi.Capability {
  return {
    checkedAt: 0,
    supported: false,
  };
}

function createEmptyCapabilities(): CacheMonitorApi.Capabilities {
  return {
    infoAvailable: createUnavailableCapability(),
    latencyAvailable: createUnavailableCapability(),
    memoryUsageAvailable: createUnavailableCapability(),
    scanAvailable: createUnavailableCapability(),
  };
}

function createEmptySampling(): CacheMonitorApi.Sampling {
  return {
    durationMs: 0,
    sampled: false,
    scanComplete: false,
    scannedKeys: 0,
    scanLimit: 0,
  };
}

function createEmptyLocalCacheStats(): CacheMonitorApi.LocalCacheStats {
  return {
    localEnabled: false,
    localMaximumSize: 0,
    localTtlSeconds: 0,
    loaderLoadTotal: 0,
    partitions: [],
    redisHitTotal: 0,
    redisMissTotal: 0,
  };
}

function normalizeLocalCacheStats(
  stats?: CacheMonitorApi.LocalCacheStats,
): CacheMonitorApi.LocalCacheStats {
  if (!stats) return createEmptyLocalCacheStats();
  return {
    ...stats,
    partitions: stats.partitions ?? [],
  };
}

function createEmptyStats(): CacheMonitorApi.Stats {
  return {
    businessStats: [],
    capabilities: createEmptyCapabilities(),
    keyspaceStats: {
      available: false,
      items: [],
    },
    latencyStats: {
      available: false,
      events: [],
    },
    localCacheStats: createEmptyLocalCacheStats(),
    memoryStats: {
      available: false,
      fragmentationRatio: 0,
      usedMemory: 0,
      usedMemoryHuman: '',
      usedMemoryPeak: 0,
      usedMemoryPeakHuman: '',
      usedMemoryRss: 0,
      usedMemoryRssHuman: '',
    },
    performanceStats: {
      available: false,
      evictedKeys: 0,
      expiredKeys: 0,
      hitRate: 0,
      hits: 0,
      misses: 0,
      opsPerSec: 0,
    },
    sampling: createEmptySampling(),
  };
}

function normalizeCapabilities(
  capabilities?: CacheMonitorApi.Capabilities,
): CacheMonitorApi.Capabilities {
  const defaults = createEmptyCapabilities();
  return {
    infoAvailable: {
      ...defaults.infoAvailable,
      ...capabilities?.infoAvailable,
    },
    latencyAvailable: {
      ...defaults.latencyAvailable,
      ...capabilities?.latencyAvailable,
    },
    memoryUsageAvailable: {
      ...defaults.memoryUsageAvailable,
      ...capabilities?.memoryUsageAvailable,
    },
    scanAvailable: {
      ...defaults.scanAvailable,
      ...capabilities?.scanAvailable,
    },
  };
}

function normalizeSampling(
  sampling?: CacheMonitorApi.Sampling,
): CacheMonitorApi.Sampling {
  return { ...createEmptySampling(), ...sampling };
}

function normalizeOverview(
  overview: CacheMonitorApi.Overview,
): CacheMonitorApi.Overview {
  return {
    ...overview,
    capabilities: normalizeCapabilities(overview.capabilities),
    sampling: normalizeSampling(overview.sampling),
  };
}

function normalizeStats(stats: CacheMonitorApi.Stats): CacheMonitorApi.Stats {
  return {
    ...stats,
    businessStats: stats.businessStats ?? [],
    capabilities: normalizeCapabilities(stats.capabilities),
    keyspaceStats: {
      available: stats.keyspaceStats?.available ?? false,
      items: stats.keyspaceStats?.items ?? [],
      reason: stats.keyspaceStats?.reason,
    },
    latencyStats: {
      available: stats.latencyStats?.available ?? false,
      events: stats.latencyStats?.events ?? [],
      reason: stats.latencyStats?.reason,
    },
    localCacheStats: normalizeLocalCacheStats(stats.localCacheStats),
    memoryStats: {
      available: stats.memoryStats?.available ?? false,
      fragmentationRatio: stats.memoryStats?.fragmentationRatio ?? 0,
      reason: stats.memoryStats?.reason,
      sampledKeyMemory: stats.memoryStats?.sampledKeyMemory,
      usedMemory: stats.memoryStats?.usedMemory ?? 0,
      usedMemoryHuman: stats.memoryStats?.usedMemoryHuman ?? '',
      usedMemoryPeak: stats.memoryStats?.usedMemoryPeak ?? 0,
      usedMemoryPeakHuman: stats.memoryStats?.usedMemoryPeakHuman ?? '',
      usedMemoryRss: stats.memoryStats?.usedMemoryRss ?? 0,
      usedMemoryRssHuman: stats.memoryStats?.usedMemoryRssHuman ?? '',
    },
    performanceStats: {
      available: stats.performanceStats?.available ?? false,
      evictedKeys: stats.performanceStats?.evictedKeys ?? 0,
      expiredKeys: stats.performanceStats?.expiredKeys ?? 0,
      hitRate: stats.performanceStats?.hitRate ?? 0,
      hits: stats.performanceStats?.hits ?? 0,
      misses: stats.performanceStats?.misses ?? 0,
      opsPerSec: stats.performanceStats?.opsPerSec ?? 0,
      reason: stats.performanceStats?.reason,
    },
    sampling: normalizeSampling(stats.sampling),
  };
}

function normalizeHealth(
  health: CacheMonitorApi.Health,
): CacheMonitorApi.Health {
  return {
    ...health,
    capabilities: normalizeCapabilities(health.capabilities),
    sampling: normalizeSampling(health.sampling),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
function isCacheSnapshot(value: unknown): value is CacheMonitorApi.Snapshot {
  if (!isRecord(value)) return false;
  return (
    typeof value.available === 'boolean' &&
    Number.isFinite(value.sampledAt) &&
    isRecord(value.status) &&
    isRecord(value.throughput) &&
    isRecord(value.keyspace) &&
    isRecord(value.memory) &&
    isRecord(value.clients) &&
    isRecord(value.events) &&
    isRecord(value.persistence) &&
    isRecord(value.replication)
  );
}

function parseSnapshotMessage(
  value: unknown,
): CacheMonitorApi.MonitorSnapshotMessage | null {
  if (
    !isRecord(value) ||
    value.type !== 'SNAPSHOT' ||
    value.topic !== 'cache'
  ) {
    return null;
  }
  if (
    typeof value.sequence !== 'number' ||
    !Number.isFinite(value.sequence) ||
    typeof value.sampledAt !== 'number' ||
    !Number.isFinite(value.sampledAt) ||
    !isCacheSnapshot(value.data)
  ) {
    return null;
  }
  return {
    data: value.data,
    sampledAt: value.sampledAt,
    sequence: value.sequence,
    topic: 'cache',
    type: 'SNAPSHOT',
  };
}

function clampInterval(intervalMs: number): number {
  return Math.max(MIN_INTERVAL_MS, Math.min(MAX_INTERVAL_MS, intervalMs));
}

/**
 * 缓存监控页面的数据与实时连接状态机。
 * 高频路径仅消费 /snapshot 或 cache WebSocket 主题；SCAN、LATENCY、SLOWLOG 和
 * MEMORY USAGE 继续保留给显式诊断/键管理操作，不参与自动刷新。
 */
export function useCacheMonitor() {
  const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

  const loading = ref(false);
  const diagnosticsLoading = ref(false);
  const diagnosticsLoaded = ref(false);
  const keySearchLoading = ref(false);
  const keyDetailLoading = ref(false);
  const overview = ref<CacheMonitorApi.Overview>(normalizeOverview({}));
  const stats = ref<CacheMonitorApi.Stats>(createEmptyStats());
  const config = ref<CacheMonitorApi.Config>({});
  const health = ref<CacheMonitorApi.Health>(normalizeHealth({}));
  const snapshot = ref<CacheMonitorApi.Snapshot | null>(null);
  const snapshotError = ref<string>();
  const connectionState = ref<CacheMonitorApi.MonitorConnectionState>('off');
  const keySearch = ref<CacheMonitorApi.KeySearchResult>({});
  const keyDetail = ref<CacheMonitorApi.KeyDetail>({});
  const clearing = ref(false);
  const clearingAll = ref(false);
  const clearingPattern = ref(false);
  const deletingKeys = ref(false);

  let autoRefreshEnabled = false;
  let configuredIntervalMs = DEFAULT_INTERVAL_MS;
  let disposed = false;
  let snapshotRequest: null | Promise<CacheMonitorApi.Snapshot | null> = null;
  let ws: null | WebSocket = null;
  let wsAuthenticated = false;
  let wsSubscribed = false;
  let socketHandlers: null | SocketHandlers = null;
  let heartbeat: null | WsHeartbeat = null;
  let reconnectAttempts = 0;
  let reconnectTimer: null | Timer = null;
  let fallbackPollTimer: null | Timer = null;
  let recoveryTimer: null | Timer = null;
  let lastSequence: null | number = null;
  let lastSampledAt = 0;

  function getCurrentPattern() {
    return keySearch.value.pattern || DEFAULT_KEY_PATTERN;
  }

  function buildWsUrl(): null | string {
    if (!useAccessStore().accessToken || !globalThis.location) return null;
    const protocol = globalThis.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = new URL(apiURL, globalThis.location.origin);
    return `${protocol}//${url.host}/ws/monitor`;
  }

  function isNewerSnapshot(sampledAt: number, sequence?: number): boolean {
    if (sampledAt < lastSampledAt) return false;
    if (sampledAt > lastSampledAt) return true;
    if (sequence === undefined) return false;
    return lastSequence === null || sequence > lastSequence;
  }

  function applySnapshot(
    data: CacheMonitorApi.Snapshot,
    sequence?: number,
    sampledAt = data.sampledAt,
  ): boolean {
    if (!isNewerSnapshot(sampledAt, sequence)) return false;
    snapshot.value = data;
    snapshotError.value = data.available
      ? undefined
      : (data.reason ?? undefined);
    lastSampledAt = sampledAt;
    if (sequence !== undefined) lastSequence = sequence;
    return true;
  }

  async function fetchSnapshot(): Promise<CacheMonitorApi.Snapshot | null> {
    if (snapshotRequest) return snapshotRequest;
    loading.value = true;
    snapshotRequest = getCacheSnapshot()
      .then((data) => {
        applySnapshot(data);
        return data;
      })
      .catch(() => {
        snapshotError.value = $t('page.monitor.cache.snapshotFetchFailed');
        return null;
      })
      .finally(() => {
        loading.value = false;
        snapshotRequest = null;
      });
    return snapshotRequest;
  }

  /** 保留原 action 名称，手动刷新也只读取轻量 snapshot。 */
  async function fetchAll() {
    await fetchSnapshot();
  }

  /** 显式加载高成本诊断；自动刷新绝不调用此方法。 */
  async function fetchDiagnostics() {
    diagnosticsLoading.value = true;
    try {
      const [overviewData, statsData, healthData] = await Promise.allSettled([
        getCacheOverview(),
        getCacheStats(),
        getCacheHealth(),
      ]);
      if (overviewData.status === 'fulfilled') {
        overview.value = normalizeOverview(overviewData.value);
      }
      if (statsData.status === 'fulfilled') {
        stats.value = normalizeStats(statsData.value);
      }
      if (healthData.status === 'fulfilled') {
        health.value = normalizeHealth(healthData.value);
      }
    } finally {
      diagnosticsLoaded.value = true;
      diagnosticsLoading.value = false;
    }
  }

  async function fetchStaticConfig() {
    try {
      config.value = await getCacheConfig();
    } catch {
      // 配置不影响实时快照；保留空配置以便页面继续工作。
    }
  }

  async function handleClearCache(cacheName: string) {
    clearing.value = true;
    try {
      const result = await clearCache(cacheName);
      message.success(
        result ??
          $t('page.monitor.cache.clearCacheSuccess', { name: cacheName }),
      );
      await fetchSnapshot();
      if (keySearch.value.pattern) await searchKeys(getCurrentPattern());
    } catch {
      message.error(
        $t('page.monitor.cache.clearCacheFailed', { name: cacheName }),
      );
    } finally {
      clearing.value = false;
    }
  }

  async function handleClearAll() {
    clearingAll.value = true;
    try {
      const result = await clearAllCache();
      message.success(result ?? $t('page.monitor.cache.clearAllSuccess'));
      await fetchSnapshot();
      if (keySearch.value.pattern) await searchKeys(getCurrentPattern());
    } catch {
      message.error($t('page.monitor.cache.clearAllFailed'));
    } finally {
      clearingAll.value = false;
    }
  }

  async function handleClearPattern(pattern: string) {
    clearingPattern.value = true;
    try {
      const result = await clearByPattern(pattern);
      message.success(
        $t('page.monitor.cache.clearPatternSuccess', {
          count: result.deletedCount ?? 0,
        }),
      );
      await fetchSnapshot();
      await searchKeys(pattern);
    } catch {
      message.error($t('page.monitor.cache.clearPatternFailed'));
    } finally {
      clearingPattern.value = false;
    }
  }

  async function searchKeys(pattern: string, limit = 100) {
    keySearchLoading.value = true;
    try {
      keySearch.value = await getKeysByPattern(
        pattern.trim() || DEFAULT_KEY_PATTERN,
        limit,
      );
    } catch {
      keySearch.value = { error: $t('page.monitor.cache.searchFailed') };
    } finally {
      keySearchLoading.value = false;
    }
  }

  async function fetchKeyDetail(keyName: string) {
    keyDetailLoading.value = true;
    keyDetail.value = {};
    try {
      keyDetail.value = await getKeyDetail(keyName);
    } catch {
      keyDetail.value = { error: $t('page.monitor.cache.keyDetailFailed') };
    } finally {
      keyDetailLoading.value = false;
    }
  }

  async function handleDeleteKeys(keys: string[]) {
    deletingKeys.value = true;
    try {
      const result = await deleteKeys(keys);
      message.success(
        $t('page.monitor.cache.batchDeleteSuccess', {
          count: result.deletedCount ?? keys.length,
        }),
      );
      await fetchSnapshot();
      if (keySearch.value.pattern) await searchKeys(getCurrentPattern());
    } catch {
      message.error($t('page.monitor.cache.batchDeleteFailed'));
    } finally {
      deletingKeys.value = false;
    }
  }

  function clearTimer(timer: null | Timer) {
    if (timer) clearTimeout(timer);
  }

  function detachSocket(socket: WebSocket) {
    if (!socketHandlers) return;
    socket.removeEventListener('open', socketHandlers.open);
    socket.removeEventListener('message', socketHandlers.message);
    socket.removeEventListener('close', socketHandlers.close);
    socket.removeEventListener('error', socketHandlers.error);
    socketHandlers = null;
    heartbeat?.stop();
    heartbeat = null;
  }

  function closeSocket(sendUnsubscribe: boolean) {
    const socket = ws;
    const wasAuthenticated = wsAuthenticated;
    ws = null;
    wsAuthenticated = false;
    wsSubscribed = false;
    if (!socket) return;
    if (
      sendUnsubscribe &&
      socket.readyState === WebSocket.OPEN &&
      wasAuthenticated
    ) {
      try {
        socket.send(JSON.stringify({ topic: 'cache', type: 'UNSUBSCRIBE' }));
      } catch {
        // Closing remains the final cleanup path.
      }
    }
    detachSocket(socket);
    try {
      socket.close();
    } catch {
      // 浏览器 Socket 已关闭时无需额外处理。
    }
  }

  function stopFallbackPolling() {
    clearTimer(fallbackPollTimer);
    fallbackPollTimer = null;
  }

  function stopRecovery() {
    clearTimer(recoveryTimer);
    recoveryTimer = null;
  }

  function scheduleRecovery() {
    if (
      !autoRefreshEnabled ||
      recoveryTimer ||
      connectionState.value !== 'degraded'
    ) {
      return;
    }
    recoveryTimer = setTimeout(() => {
      recoveryTimer = null;
      if (!autoRefreshEnabled || connectionState.value !== 'degraded') return;
      reconnectAttempts = 0;
      connectWebSocket();
      scheduleRecovery();
    }, WS_RECOVERY_DELAY_MS);
  }

  function enterFallback() {
    if (!autoRefreshEnabled) return;
    connectionState.value = 'degraded';
    closeSocket(false);
    if (!fallbackPollTimer) {
      void fetchSnapshot();
      fallbackPollTimer = setInterval(() => {
        void fetchSnapshot();
      }, configuredIntervalMs);
    }
    scheduleRecovery();
  }

  function scheduleReconnect() {
    if (!autoRefreshEnabled || reconnectTimer) return;
    if (reconnectAttempts >= WS_RECONNECT_MAX_ATTEMPTS) {
      enterFallback();
      return;
    }
    connectionState.value = 'connecting';
    const delay = Math.min(
      WS_RECONNECT_BASE_DELAY_MS * 2 ** reconnectAttempts,
      WS_RECONNECT_MAX_DELAY_MS,
    );
    reconnectAttempts++;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connectWebSocket();
    }, delay);
  }

  function handleSocketFailure(socket: WebSocket) {
    if (socket !== ws) return;
    ws = null;
    wsAuthenticated = false;
    wsSubscribed = false;
    detachSocket(socket);
    try {
      if (
        socket.readyState === WebSocket.CONNECTING ||
        socket.readyState === WebSocket.OPEN
      ) {
        socket.close();
      }
    } catch {
      // Socket 错误后的关闭为尽力而为。
    }
    scheduleReconnect();
  }

  function sendSubscribe(socket: WebSocket) {
    if (socket !== ws || socket.readyState !== WebSocket.OPEN) return;
    socket.send(
      JSON.stringify({
        interval: configuredIntervalMs,
        topic: 'cache',
        type: 'SUBSCRIBE',
      }),
    );
  }

  function sendInterval() {
    if (
      !wsAuthenticated ||
      !wsSubscribed ||
      !ws ||
      ws.readyState !== WebSocket.OPEN
    ) {
      return;
    }
    ws.send(
      JSON.stringify({
        interval: configuredIntervalMs,
        topic: 'cache',
        type: 'SET_INTERVAL',
      }),
    );
  }

  function handleSocketMessage(socket: WebSocket, event: MessageEvent) {
    if (socket === ws) {
      heartbeat?.markAlive();
    }
    let payload: unknown;
    try {
      payload = JSON.parse(String(event.data));
    } catch {
      return;
    }
    if (!isRecord(payload)) return;
    if (payload.type === 'AUTHENTICATED') {
      if (socket === ws) {
        wsAuthenticated = true;
        sendSubscribe(socket);
      }
      return;
    }
    if (payload.type === 'SUBSCRIBED' && payload.topic === 'cache') {
      if (socket === ws) {
        wsSubscribed = true;
      }
      return;
    }
    if (payload.type === 'ERROR') {
      // 主题错误不会影响同一连接上的其他主题；本 composable 仅拥有 cache
      // 订阅，因此只将未指定主题或 cache 主题视为实时路径失败。
      if (payload.topic !== undefined && payload.topic !== 'cache') return;
      snapshotError.value =
        typeof payload.message === 'string'
          ? payload.message
          : $t('page.monitor.cache.realtimeUnavailable');
      handleSocketFailure(socket);
      return;
    }
    const messagePayload = parseSnapshotMessage(payload);
    if (!messagePayload) return;
    if (
      applySnapshot(
        messagePayload.data,
        messagePayload.sequence,
        messagePayload.sampledAt,
      )
    ) {
      reconnectAttempts = 0;
      clearTimer(reconnectTimer);
      reconnectTimer = null;
      stopFallbackPolling();
      stopRecovery();
      connectionState.value = 'live';
    }
  }

  function connectWebSocket() {
    if (!autoRefreshEnabled || disposed || ws || reconnectTimer) return;
    const wsUrl = buildWsUrl();
    if (!wsUrl) {
      enterFallback();
      return;
    }
    connectionState.value = 'connecting';
    let socket: WebSocket;
    try {
      socket = new WebSocket(wsUrl);
    } catch {
      scheduleReconnect();
      return;
    }
    ws = socket;
    const handlers: SocketHandlers = {
      close: () => handleSocketFailure(socket),
      error: () => handleSocketFailure(socket),
      message: (event) => handleSocketMessage(socket, event),
      open: () => {
        if (socket !== ws) return;
        const token = useAccessStore().accessToken;
        if (!token) {
          handleSocketFailure(socket);
          return;
        }
        try {
          socket.send(JSON.stringify({ token, type: 'AUTH' }));
        } catch {
          handleSocketFailure(socket);
        }
      },
    };
    socketHandlers = handlers;
    socket.addEventListener('open', handlers.open);
    socket.addEventListener('message', handlers.message);
    socket.addEventListener('close', handlers.close);
    socket.addEventListener('error', handlers.error);
    heartbeat?.stop();
    heartbeat = createWsHeartbeat({
      sendPing: () => {
        if (socket.readyState === WebSocket.OPEN) {
          socket.send('ping');
        }
      },
      onStale: () => handleSocketFailure(socket),
    });
    heartbeat.start();
  }

  function startAutoRefresh(intervalMs = DEFAULT_INTERVAL_MS) {
    configuredIntervalMs = clampInterval(intervalMs);
    autoRefreshEnabled = true;
    if (connectionState.value === 'off') connectionState.value = 'connecting';
    if (connectionState.value === 'degraded') {
      stopFallbackPolling();
      enterFallback();
      return;
    }
    if (ws && wsSubscribed) {
      sendInterval();
      return;
    }
    connectWebSocket();
  }

  function stopAutoRefresh() {
    autoRefreshEnabled = false;
    clearTimer(reconnectTimer);
    reconnectTimer = null;
    stopFallbackPolling();
    stopRecovery();
    closeSocket(true);
    connectionState.value = 'off';
  }

  async function initialize() {
    await Promise.allSettled([fetchSnapshot(), fetchStaticConfig()]);
    if (!disposed) startAutoRefresh(configuredIntervalMs);
  }

  onMounted(() => {
    void initialize();
  });

  onUnmounted(() => {
    disposed = true;
    stopAutoRefresh();
  });

  return {
    clearing,
    clearingAll,
    clearingPattern,
    config,
    connectionState,
    deletingKeys,
    diagnosticsLoaded,
    diagnosticsLoading,
    fetchAll,
    fetchDiagnostics,
    fetchKeyDetail,
    fetchSnapshot,
    handleClearAll,
    handleClearCache,
    handleClearPattern,
    handleDeleteKeys,
    health,
    keyDetail,
    keyDetailLoading,
    keySearch,
    keySearchLoading,
    loading,
    overview,
    searchKeys,
    snapshot,
    snapshotError,
    startAutoRefresh,
    stats,
    stopAutoRefresh,
  };
}
