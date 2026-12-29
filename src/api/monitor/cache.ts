import { requestClient } from '#/api/request';

export namespace CacheMonitorApi {
  /** 指标或功能的可用性说明；不可用时不会伪造数值。 */
  export interface Availability {
    available: boolean;
    reason?: null | string;
  }

  export interface Capability {
    checkedAt: number;
    reason?: string;
    supported: boolean;
  }

  export interface Capabilities {
    infoAvailable: Capability;
    latencyAvailable: Capability;
    memoryUsageAvailable: Capability;
    scanAvailable: Capability;
  }

  export interface Sampling {
    durationMs: number;
    reason?: string;
    sampled: boolean;
    scanComplete: boolean;
    scannedKeys: number;
    scanLimit: number;
  }

  /** 仅由 Redis INFO 构建、可通过 HTTP 或 cache WebSocket 主题取得的实时快照。 */
  export interface Snapshot {
    available: boolean;
    clients: SnapshotClients;
    events: SnapshotEvents;
    keyspace: SnapshotKeyspace;
    memory: SnapshotMemory;
    persistence: SnapshotPersistence;
    reason?: null | string;
    replication: SnapshotReplication;
    sampledAt: number;
    status: SnapshotStatus;
    throughput: SnapshotThroughput;
  }

  export interface SnapshotStatus extends Availability {
    redisVersion?: null | string;
    uptimeSeconds?: null | number;
  }

  /** gauge、累计 total 和相邻样本 interval 指标均明确命名。 */
  export interface SnapshotThroughput extends Availability {
    commandRatePerSecond?: null | number;
    hitRatePercent?: null | number;
    instantaneousOpsPerSecond?: null | number;
    keyspaceHitsTotal?: null | number;
    keyspaceMissesTotal?: null | number;
    totalCommandsProcessed?: null | number;
  }

  export interface SnapshotDatabase {
    avgTtlMillis?: null | number;
    database: string;
    expires?: null | number;
    keys?: null | number;
  }

  export interface SnapshotKeyspace extends Availability {
    databases: SnapshotDatabase[];
    expiresTotal?: null | number;
    keysTotal?: null | number;
  }

  export interface SnapshotMemory extends Availability {
    evictionPolicy?: null | string;
    maxMemoryBytes?: null | number;
    maxMemoryUnlimited?: boolean | null;
    pressurePercent?: null | number;
    usedMemoryBytes?: null | number;
    usedMemoryDatasetBytes?: null | number;
    usedMemoryOverheadBytes?: null | number;
    usedMemoryPeakBytes?: null | number;
    usedMemoryRssBytes?: null | number;
  }

  export interface SnapshotClients extends Availability {
    blockedClients?: null | number;
    connectedClients?: null | number;
    rejectedConnectionsTotal?: null | number;
  }

  export interface SnapshotEvents extends Availability {
    evictedKeysTotal?: null | number;
    expiredKeysTotal?: null | number;
  }

  export interface SnapshotPersistence extends Availability {
    aofEnabled?: boolean | null;
    aofLastRewriteStatus?: null | string;
    aofRewriteInProgress?: boolean | null;
    rdbBackgroundSaveInProgress?: boolean | null;
    rdbLastBackgroundSaveStatus?: null | string;
    rdbLastSaveEpochSeconds?: null | number;
  }

  export interface SnapshotReplication extends Availability {
    connectedReplicas?: null | number;
    masterLinkStatus?: null | string;
    role?: null | string;
  }

  export type MonitorConnectionState =
    | 'connecting'
    | 'degraded'
    | 'live'
    | 'off';

  export interface MonitorSnapshotMessage {
    data: Snapshot;
    sampledAt: number;
    sequence: number;
    topic: 'cache';
    type: 'SNAPSHOT';
  }

  export interface KeyspaceStat {
    avgTtl: number;
    db: string;
    expires: number;
    keys: number;
  }

  export interface KeyspaceStats {
    available: boolean;
    items: KeyspaceStat[];
    reason?: string;
  }

  /** 按需 HTTP 诊断的兼容契约；实时路径不使用此对象。 */
  export interface PerformanceStats {
    available: boolean;
    evictedKeys: number;
    expiredKeys: number;
    hitRate: number;
    hits: number;
    misses: number;
    opsPerSec: number;
    reason?: string;
  }

  /** 按需 HTTP 诊断的兼容契约；实时路径不使用 sampledKeyMemory。 */
  export interface MemoryStats {
    available: boolean;
    fragmentationRatio: number;
    reason?: string;
    sampledKeyMemory?: number;
    usedMemory: number;
    usedMemoryHuman: string;
    usedMemoryPeak: number;
    usedMemoryPeakHuman: string;
    usedMemoryRss: number;
    usedMemoryRssHuman: string;
  }

  export interface LatencyEvent {
    event: string;
    latestMs: number;
    maxMs: number;
    timestamp: number;
  }

  export interface LatencyStats {
    available: boolean;
    events: LatencyEvent[];
    reason?: string;
  }

  /** 高成本 SCAN 得出的有界业务键样本，不是 Redis 全量键数。 */
  export interface CacheCategoryStat {
    count: number;
    key: string;
    labelKey: string;
  }

  /** 本进程单个缓存分区的 L1(Caffeine)指标。 */
  export interface LocalCachePartition {
    cacheName: string;
    estimatedSize: number;
    evictionCount: number;
    hitCount: number;
    /** 0-1 之间的小数，展示层自行换算百分比。 */
    hitRate: number;
    loadFailureCount: number;
    loadSuccessCount: number;
    missCount: number;
    totalLoadTimeNanos: number;
  }

  /**
   * 本进程视角的缓存指标：各分区 L1 命中率 + L2 命中/回源漏斗计数。
   * 多实例部署时各实例独立累计，不代表集群总量。
   */
  export interface LocalCacheStats {
    localEnabled: boolean;
    localMaximumSize: number;
    localTtlSeconds: number;
    loaderLoadTotal: number;
    partitions: LocalCachePartition[];
    redisHitTotal: number;
    redisMissTotal: number;
    timestamp?: number;
  }

  export interface Overview {
    cacheProvider?: string;
    capabilities?: Capabilities;
    error?: string;
    keyPrefix?: string;
    keyspaceHits?: string;
    keyspaceMisses?: string;
    opsPerSec?: string;
    redisConnected?: boolean;
    sampledKeyCount?: number;
    sampling?: Sampling;
    timestamp?: number;
  }

  export interface Stats {
    businessStats?: CacheCategoryStat[];
    capabilities?: Capabilities;
    error?: string;
    keyspaceStats?: KeyspaceStats;
    /** 本进程 L1(Caffeine)/读路径漏斗指标；后端未提供时为 undefined。 */
    localCacheStats?: LocalCacheStats;
    latencyStats?: LatencyStats;
    memoryStats?: MemoryStats;
    performanceStats?: PerformanceStats;
    redisInfo?: RedisInfo;
    sampledPandaKeyCount?: number;
    sampledKeyCount?: number;
    sampledOtherKeyCount?: number;
    sampling?: Sampling;
    timestamp?: number;
  }

  export interface RedisInfo {
    architecture?: string;
    clusterEnabled?: boolean;
    connectedClients?: string;
    connectedSlaves?: string;
    error?: string;
    masterHost?: string;
    masterLinkStatus?: string;
    masterPort?: string;
    memFragmentationRatio?: string;
    process_id?: string;
    role?: string;
    tcp_port?: string;
    uptime?: string;
    usedMemory?: string;
    version?: string;
  }

  export interface RedisConfig {
    defaultTtl?: string;
    provider?: string;
  }

  export interface Config {
    [key: string]: unknown;
    businessTtl?: Record<string, string>;
    cacheProvider?: string;
    error?: string;
    keyPrefix?: string;
    redisConfig?: RedisConfig;
    timestamp?: number;
  }

  export interface Health {
    cacheHealthy?: boolean;
    capabilities?: Capabilities;
    error?: string;
    message?: string;
    redisConnected?: boolean;
    sampledKeyCount?: number;
    sampling?: Sampling;
    status?: 'DOWN' | 'UP';
    timestamp?: number;
  }

  export interface KeySearchResult {
    error?: string;
    keys?: string[];
    limit?: number;
    pattern?: string;
    sampledKeyCount?: number;
    sampling?: Sampling;
    timestamp?: number;
  }

  /** 缓存键详情仅提供元数据，不返回缓存值。 */
  export interface KeyDetail {
    error?: string;
    key?: string;
    memoryUsage?: number;
    memoryUsageAvailable?: boolean;
    memoryUsageReason?: string;
    timestamp?: number;
    ttl?: number;
    type?: string;
  }

  export interface ClearPatternResult {
    deletedCount?: number;
  }

  export interface DeleteKeysResult {
    deletedCount?: number;
  }
}

/** 获取轻量实时快照；不会执行 SCAN、LATENCY、SLOWLOG 或 MEMORY USAGE。 */
export function getCacheSnapshot() {
  return requestClient.get<CacheMonitorApi.Snapshot>('/monitor/cache/snapshot');
}

/** 获取缓存概览（按需诊断）。 */
export function getCacheOverview() {
  return requestClient.get<CacheMonitorApi.Overview>('/monitor/cache/overview');
}

/** 获取缓存统计（按需诊断，可能包含有界 SCAN、LATENCY 和 MEMORY USAGE）。 */
export function getCacheStats() {
  return requestClient.get<CacheMonitorApi.Stats>('/monitor/cache/stats');
}

export function getCacheConfig() {
  return requestClient.get<CacheMonitorApi.Config>('/monitor/cache/config');
}

export function getCacheHealth() {
  return requestClient.get<CacheMonitorApi.Health>('/monitor/cache/health');
}

export function getKeysByPattern(pattern: string, limit = 100) {
  return requestClient.get<CacheMonitorApi.KeySearchResult>(
    '/monitor/cache/keys',
    {
      params: { limit, pattern },
    },
  );
}

export function getKeyDetail(keyName: string) {
  return requestClient.get<CacheMonitorApi.KeyDetail>(
    '/monitor/cache/key-detail',
    {
      params: { keyName },
    },
  );
}

export function clearCache(cacheName: string) {
  return requestClient.post<string>(
    `/monitor/cache/clear/${encodeURIComponent(cacheName)}`,
  );
}

export function clearByPattern(pattern: string) {
  return requestClient.post<CacheMonitorApi.ClearPatternResult>(
    `/monitor/cache/clear-pattern?pattern=${encodeURIComponent(pattern)}`,
  );
}

export function clearAllCache() {
  return requestClient.post<string>('/monitor/cache/clear-all');
}

export function deleteKeys(keys: string[]) {
  return requestClient.post<CacheMonitorApi.DeleteKeysResult>(
    '/monitor/cache/keys/delete',
    { keys },
  );
}
