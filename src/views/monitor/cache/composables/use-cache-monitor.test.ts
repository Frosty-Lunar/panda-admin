import type { CacheMonitorApi } from '#/api/monitor/cache';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as cacheApi from '#/api/monitor/cache';

import { useCacheMonitor } from './use-cache-monitor';

vi.mock('@panda/hooks', () => ({
  useAppConfig: () => ({ apiURL: '/api' }),
}));

vi.mock('@panda/stores', () => ({
  useAccessStore: () => ({ accessToken: '' }),
}));

vi.mock('@panda-core/shadcn-ui', () => ({
  message: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

vi.mock('#/api/monitor/cache', () => ({
  clearAllCache: vi.fn(),
  clearByPattern: vi.fn(),
  clearCache: vi.fn(),
  deleteKeys: vi.fn(),
  getCacheConfig: vi.fn(),
  getCacheHealth: vi.fn(),
  getCacheOverview: vi.fn(),
  getCacheSnapshot: vi.fn(),
  getCacheStats: vi.fn(),
  getKeyDetail: vi.fn(),
  getKeysByPattern: vi.fn(),
}));

vi.mock('vue', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    onMounted: vi.fn(),
    onUnmounted: vi.fn(),
  };
});

function createDeferred<T>() {
  let resolvePromise: ((value: T) => void) | undefined;
  const promise = new Promise<T>((resolve) => {
    resolvePromise = resolve;
  });

  if (!resolvePromise) {
    throw new Error('Deferred promise resolver was not initialized');
  }

  return { promise, resolve: resolvePromise };
}

function createSnapshot(): CacheMonitorApi.Snapshot {
  return {
    available: true,
    clients: { available: true },
    events: { available: true },
    keyspace: { available: true, databases: [] },
    memory: { available: true },
    persistence: { available: true },
    replication: { available: true },
    sampledAt: 1,
    status: { available: true },
    throughput: { available: true },
  };
}

function resetApiMocks() {
  vi.mocked(cacheApi.clearAllCache).mockResolvedValue('cleared');
  vi.mocked(cacheApi.clearByPattern).mockResolvedValue({ deletedCount: 0 });
  vi.mocked(cacheApi.clearCache).mockResolvedValue('cleared');
  vi.mocked(cacheApi.deleteKeys).mockResolvedValue({ deletedCount: 0 });
  vi.mocked(cacheApi.getCacheConfig).mockResolvedValue({});
  vi.mocked(cacheApi.getCacheHealth).mockResolvedValue({});
  vi.mocked(cacheApi.getCacheOverview).mockResolvedValue({});
  vi.mocked(cacheApi.getCacheSnapshot).mockResolvedValue(createSnapshot());
  vi.mocked(cacheApi.getCacheStats).mockResolvedValue({});
  vi.mocked(cacheApi.getKeyDetail).mockResolvedValue({});
  vi.mocked(cacheApi.getKeysByPattern).mockResolvedValue({});
}

describe('useCacheMonitor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetApiMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('provides stable defaults for unavailable diagnostics', async () => {
    const monitor = useCacheMonitor();

    await monitor.fetchAll();

    expect(cacheApi.getCacheSnapshot).toHaveBeenCalledOnce();
    expect(cacheApi.getCacheOverview).not.toHaveBeenCalled();
    expect(monitor.overview.value.capabilities).toEqual({
      infoAvailable: { checkedAt: 0, supported: false },
      latencyAvailable: { checkedAt: 0, supported: false },
      memoryUsageAvailable: { checkedAt: 0, supported: false },
      scanAvailable: { checkedAt: 0, supported: false },
    });
    expect(monitor.overview.value.sampling).toEqual({
      durationMs: 0,
      sampled: false,
      scanComplete: false,
      scannedKeys: 0,
      scanLimit: 0,
    });
    expect(monitor.stats.value.businessStats).toEqual([]);
    expect(monitor.stats.value.keyspaceStats).toEqual({
      available: false,
      items: [],
    });
    expect(monitor.stats.value.latencyStats).toEqual({
      available: false,
      events: [],
    });
    expect(monitor.stats.value.performanceStats).toMatchObject({
      available: false,
      evictedKeys: 0,
      expiredKeys: 0,
      hitRate: 0,
      hits: 0,
      misses: 0,
      opsPerSec: 0,
    });
  });

  it('refreshes the lightweight snapshot after a cache clear', async () => {
    const monitor = useCacheMonitor();
    const clearRequest = createDeferred<string>();
    vi.mocked(cacheApi.clearCache).mockReturnValueOnce(clearRequest.promise);

    const clearOperation = monitor.handleClearCache('user');

    expect(cacheApi.getCacheSnapshot).not.toHaveBeenCalled();
    clearRequest.resolve('cleared');
    await clearOperation;

    expect(cacheApi.getCacheSnapshot).toHaveBeenCalledOnce();
    expect(cacheApi.getCacheOverview).not.toHaveBeenCalled();
  });
});
