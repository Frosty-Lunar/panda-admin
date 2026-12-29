<script lang="ts" setup>
import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed, ref, watch } from 'vue';

import { LoaderCircle, RefreshCw } from '@panda/icons';

import {
  PandaButton,
  PandaTooltip,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@panda-core/shadcn-ui';

import { StatusBadge } from '#/components/data-table';
import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

import { formatBytes } from '../system/composables/use-monitor-data';
import { useCacheMonitor } from './composables/use-cache-monitor';
import BusinessCacheChart from './modules/business-cache-chart.vue';
import BusinessStatsCard from './modules/business-stats-card.vue';
import CacheMetricCard from './modules/cache-metric-card.vue';
import HealthCard from './modules/health-card.vue';
import KeySearchCard from './modules/key-search-card.vue';
import KeyspaceChart from './modules/keyspace-chart.vue';
import LocalStatsCard from './modules/local-stats-card.vue';
import MemoryChart from './modules/memory-chart.vue';
import PerformanceChart from './modules/performance-chart.vue';
import RedisInfoCard from './modules/redis-info-card.vue';

const {
  loading,
  diagnosticsLoaded,
  diagnosticsLoading,
  keySearchLoading,
  keyDetailLoading,
  connectionState,
  snapshot,
  snapshotError,
  stats,
  health,
  keySearch,
  keyDetail,
  clearing,
  clearingAll,
  clearingPattern,
  deletingKeys,
  fetchAll,
  fetchDiagnostics,
  handleClearCache,
  handleClearAll,
  handleClearPattern,
  handleDeleteKeys,
  searchKeys,
  fetchKeyDetail,
  startAutoRefresh,
  stopAutoRefresh,
} = useCacheMonitor();

const autoRefresh = ref(true);
const refreshInterval = ref(30_000);
const searchPattern = ref('*');
const showKeyDetail = ref(false);

const intervalOptions = [
  { label: '10s', value: 10_000 },
  { label: '30s', value: 30_000 },
  { label: '60s', value: 60_000 },
];

watch(autoRefresh, (val) => {
  if (val) {
    startAutoRefresh(refreshInterval.value);
  } else {
    stopAutoRefresh();
  }
});

watch(refreshInterval, (val) => {
  if (autoRefresh.value) {
    startAutoRefresh(val);
  }
});

const chart = skinChartColors;

const redisConnected = computed(() => snapshot.value?.available === true);
const snapshotReason = computed(
  () =>
    snapshotError.value ??
    snapshot.value?.reason ??
    $t('page.monitor.cache.snapshotUnavailable'),
);
const keysTotal = computed(() => snapshot.value?.keyspace.keysTotal ?? 0);
const keysTotalUnavailable = computed(
  () => (snapshot.value?.keyspace.keysTotal ?? null) === null,
);
const expiresTotal = computed(() => snapshot.value?.keyspace.expiresTotal ?? 0);
const expiresTotalUnavailable = computed(
  () => (snapshot.value?.keyspace.expiresTotal ?? null) === null,
);
const connectedClients = computed(
  () => snapshot.value?.clients.connectedClients ?? 0,
);
const connectedClientsUnavailable = computed(
  () => (snapshot.value?.clients.connectedClients ?? null) === null,
);
const hitRateValue = computed(
  () => snapshot.value?.throughput.hitRatePercent ?? 0,
);
const hitRateColor = computed(() =>
  chart.healthLevel(hitRateValue.value, 90, 70),
);
const opsPerSecValue = computed(() =>
  Number(snapshot.value?.throughput.instantaneousOpsPerSecond ?? 0),
);
const opsPerSecUnavailable = computed(
  () => (snapshot.value?.throughput.instantaneousOpsPerSecond ?? null) === null,
);
const usedMemoryLabel = computed(() => {
  return formatBytes(snapshot.value?.memory.usedMemoryBytes ?? undefined);
});
const usedMemoryUnavailable = computed(
  () => (snapshot.value?.memory.usedMemoryBytes ?? null) === null,
);
const memoryPressureValue = computed(
  () => snapshot.value?.memory.pressurePercent ?? 0,
);
const memoryPressureLabel = computed(() => {
  if (snapshot.value?.memory.maxMemoryUnlimited) {
    return $t('page.monitor.cache.unlimited');
  }
  const pressure = snapshot.value?.memory.pressurePercent;
  return pressure === null || pressure === undefined
    ? $t('page.monitor.cache.notAvailable')
    : `${pressure.toFixed(1)}%`;
});
const hitRateUnavailable = computed(
  () => (snapshot.value?.throughput.hitRatePercent ?? null) === null,
);
const hitRateUnavailableReason = computed(
  () =>
    snapshot.value?.throughput.reason ??
    $t('page.monitor.cache.intervalMetricUnavailable'),
);
const memoryPressureUnavailable = computed(
  () =>
    snapshot.value?.memory.maxMemoryUnlimited !== true &&
    (snapshot.value?.memory.pressurePercent ?? null) === null,
);
const memoryPressureUnavailableReason = computed(
  () =>
    snapshot.value?.memory.reason ??
    $t('page.monitor.cache.memoryPressureUnavailable'),
);
const connectionStateLabel = computed(() => {
  const labels: Record<CacheMonitorApi.MonitorConnectionState, string> = {
    connecting: $t('page.monitor.cache.connectionConnecting'),
    degraded: $t('page.monitor.cache.connectionDegraded'),
    live: $t('page.monitor.cache.connectionLive'),
    off: $t('page.monitor.cache.connectionOff'),
  };
  return labels[connectionState.value];
});
const connectionStateTone = computed(() => {
  const tones: Record<
    CacheMonitorApi.MonitorConnectionState,
    'danger' | 'info' | 'muted' | 'success' | 'warning'
  > = {
    connecting: 'info',
    degraded: 'warning',
    live: 'success',
    off: 'muted',
  };
  return tones[connectionState.value];
});

interface CapabilityWarning {
  label: string;
  reason: string;
}

function getCapabilityWarning(
  label: string,
  capability?: CacheMonitorApi.Capability,
): CapabilityWarning | undefined {
  if (capability?.supported !== false) return undefined;
  return {
    label,
    reason: capability.reason ?? $t('page.monitor.cache.capabilityUnavailable'),
  };
}

const capabilityWarnings = computed(() => {
  const capabilities = stats.value.capabilities;
  return [
    getCapabilityWarning(
      $t('page.monitor.cache.capabilityInfo'),
      capabilities?.infoAvailable,
    ),
    getCapabilityWarning(
      $t('page.monitor.cache.capabilityLatency'),
      capabilities?.latencyAvailable,
    ),
    getCapabilityWarning(
      $t('page.monitor.cache.capabilityMemory'),
      capabilities?.memoryUsageAvailable,
    ),
    getCapabilityWarning(
      $t('page.monitor.cache.capabilityScan'),
      capabilities?.scanAvailable,
    ),
  ].filter((warning): warning is CapabilityWarning => warning !== undefined);
});

const samplingNote = computed(() => {
  const sampling = stats.value.sampling;
  if (!sampling) return '';

  const params = {
    duration: sampling.durationMs,
    limit: sampling.scanLimit,
    scanned: sampling.scannedKeys,
  };
  return sampling.scanComplete
    ? $t('page.monitor.cache.samplingComplete', params)
    : $t('page.monitor.cache.samplingPartial', params);
});

function formatTime(timestamp?: number | string) {
  if (!timestamp) return '-';
  const date = new Date(Number(timestamp));
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function handleSearch() {
  searchKeys(searchPattern.value);
}

function handleKeyDetail(keyName: string) {
  fetchKeyDetail(keyName);
}

function handleClearKey(keyName: string) {
  handleDeleteKeys([keyName]);
}

function onAutoRefreshChange(value: boolean) {
  autoRefresh.value = value === true;
}

/** reka Select 的 modelValue 是宽泛类型，这里收敛成毫秒数再写回。 */
function onIntervalChange(value: unknown) {
  const interval = Number(value);
  if (Number.isFinite(interval)) refreshInterval.value = interval;
}
</script>

<template>
  <div class="p-4">
    <!-- Header -->
    <div class="mb-4 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <h2 class="text-lg font-semibold text-foreground">
          {{ $t('page.monitor.cache.title') }}
        </h2>
        <span
          class="size-2 rounded-full"
          :class="redisConnected ? 'bg-emerald-500' : 'bg-red-500'"
        ></span>
        <StatusBadge :tone="connectionStateTone">
          {{ connectionStateLabel }}
        </StatusBadge>
        <StatusBadge :tone="redisConnected ? 'success' : 'danger'">
          {{
            redisConnected
              ? $t('page.monitor.cache.redisConnected')
              : $t('page.monitor.cache.redisDisconnected')
          }}
        </StatusBadge>
      </div>

      <div class="flex items-center gap-3">
        <span class="text-sm text-secondary-foreground">
          {{ $t('page.monitor.cache.autoRefresh') }}
        </span>
        <Switch
          :model-value="autoRefresh"
          @update:model-value="onAutoRefreshChange"
        />
        <Select
          :model-value="refreshInterval"
          @update:model-value="onIntervalChange"
        >
          <SelectTrigger class="h-8 w-[72px]" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="option in intervalOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </SelectItem>
          </SelectContent>
        </Select>
        <PandaTooltip side="bottom">
          <template #trigger>
            <PandaButton
              size="icon-sm"
              variant="outline"
              :loading="loading"
              @click="fetchAll"
            >
              <RefreshCw class="size-4" />
            </PandaButton>
          </template>
          {{ $t('page.monitor.cache.refresh') }}
        </PandaTooltip>
        <span
          v-if="snapshot?.sampledAt"
          class="text-xs text-secondary-foreground"
        >
          {{ $t('page.monitor.cache.lastUpdatedAt') }}:
          {{ formatTime(snapshot.sampledAt) }}
        </span>
      </div>
    </div>

    <div class="relative">
      <div
        v-if="loading && !snapshot"
        class="absolute inset-x-0 top-24 z-10 flex justify-center"
      >
        <LoaderCircle class="size-6 animate-spin text-muted-foreground" />
      </div>
      <div
        :class="
          loading && !snapshot
            ? 'pointer-events-none opacity-40 select-none'
            : undefined
        "
      >
        <!-- 高频轻量指标全部由 HTTP/WebSocket 共用的 snapshot 契约驱动。 -->
        <div class="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4 xl:grid-cols-8">
          <CacheMetricCard
            :color="chart.secondary"
            :has-error="!redisConnected"
            :error-message="snapshotReason"
            :title="$t('page.monitor.cache.redisConnection')"
            :value="redisConnected ? 100 : 0"
            :subtitle="
              redisConnected
                ? $t('page.monitor.cache.connected')
                : $t('page.monitor.cache.disconnected')
            "
          />
          <CacheMetricCard
            :color="chart.success"
            :has-error="keysTotalUnavailable"
            :error-message="
              snapshot?.keyspace.reason ??
              $t('page.monitor.cache.metricUnavailable')
            "
            :title="$t('page.monitor.cache.totalKeys')"
            :value="keysTotal"
            :number-label="keysTotal.toLocaleString()"
            mode="number"
          />
          <CacheMetricCard
            :color="chart.warning"
            :has-error="expiresTotalUnavailable"
            :error-message="
              snapshot?.keyspace.reason ??
              $t('page.monitor.cache.metricUnavailable')
            "
            :title="$t('page.monitor.cache.expiresTotal')"
            :value="expiresTotal"
            :number-label="expiresTotal.toLocaleString()"
            mode="number"
          />
          <CacheMetricCard
            :color="chart.success"
            :has-error="connectedClientsUnavailable"
            :error-message="
              snapshot?.clients.reason ??
              $t('page.monitor.cache.metricUnavailable')
            "
            :title="$t('page.monitor.cache.connectedClients')"
            :value="connectedClients"
            :number-label="connectedClients.toLocaleString()"
            mode="number"
          />
          <CacheMetricCard
            :color="hitRateColor"
            :has-error="hitRateUnavailable"
            :error-message="hitRateUnavailableReason"
            :title="$t('page.monitor.cache.intervalHitRate')"
            :value="hitRateValue"
            :subtitle="
              $t('page.monitor.cache.hitRateSubtitle', {
                hits: snapshot?.throughput.keyspaceHitsTotal ?? 0,
                misses: snapshot?.throughput.keyspaceMissesTotal ?? 0,
              })
            "
          />
          <CacheMetricCard
            :color="chart.secondary"
            :has-error="opsPerSecUnavailable"
            :error-message="
              snapshot?.throughput.reason ??
              $t('page.monitor.cache.metricUnavailable')
            "
            :title="$t('page.monitor.cache.qps')"
            :value="opsPerSecValue"
            :number-label="opsPerSecValue.toLocaleString()"
            mode="number"
            :subtitle="$t('page.monitor.cache.qpsSubtitle')"
          />
          <CacheMetricCard
            :color="chart.primary"
            :has-error="usedMemoryUnavailable"
            :error-message="
              snapshot?.memory.reason ??
              $t('page.monitor.cache.metricUnavailable')
            "
            :title="$t('page.monitor.cache.memoryUsed')"
            :value="snapshot?.memory.usedMemoryBytes ?? 0"
            :number-label="usedMemoryLabel"
            mode="number"
          />
          <CacheMetricCard
            :color="chart.accent(4)"
            :has-error="memoryPressureUnavailable"
            :error-message="memoryPressureUnavailableReason"
            :title="$t('page.monitor.cache.memoryPressure')"
            :value="memoryPressureValue"
            :number-label="memoryPressureLabel"
            mode="number"
          />
        </div>

        <section v-if="snapshot" class="mb-4">
          <h3 class="mb-3 text-base font-semibold text-foreground">
            {{ $t('page.monitor.cache.chartsTitle') }}
          </h3>
          <div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <div class="rounded-xl border border-border bg-card p-4">
              <h4 class="mb-3 text-sm font-semibold text-foreground">
                {{ $t('page.monitor.cache.keyspaceChartTitle') }}
              </h4>
              <KeyspaceChart :keyspace="snapshot.keyspace" />
            </div>
            <div class="rounded-xl border border-border bg-card p-4">
              <h4 class="mb-3 text-sm font-semibold text-foreground">
                {{ $t('page.monitor.cache.performanceChartTitle') }}
              </h4>
              <PerformanceChart
                :events="snapshot.events"
                :throughput="snapshot.throughput"
              />
            </div>
            <div class="rounded-xl border border-border bg-card p-4">
              <h4 class="mb-3 text-sm font-semibold text-foreground">
                {{ $t('page.monitor.cache.memoryChartTitle') }}
              </h4>
              <MemoryChart :memory="snapshot.memory" />
            </div>
          </div>
        </section>

        <section class="mb-4 rounded-xl border border-border bg-card p-4">
          <div class="flex items-center justify-between gap-4">
            <div>
              <h3 class="text-base font-semibold text-foreground">
                {{ $t('page.monitor.cache.diagnosticsTitle') }}
              </h3>
              <p class="mt-1 text-xs text-secondary-foreground">
                {{ $t('page.monitor.cache.diagnosticsDescription') }}
              </p>
            </div>
            <PandaButton :loading="diagnosticsLoading" @click="fetchDiagnostics">
              {{ $t('page.monitor.cache.loadDiagnostics') }}
            </PandaButton>
          </div>
        </section>

        <section
          v-if="
            diagnosticsLoaded && (samplingNote || capabilityWarnings.length > 0)
          "
          class="mb-4 space-y-2"
        >
          <div
            v-if="samplingNote"
            role="alert"
            class="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm"
          >
            <p class="font-medium text-foreground">
              {{ $t('page.monitor.cache.samplingTitle') }}
            </p>
            <p class="mt-0.5 text-xs text-secondary-foreground">
              {{ samplingNote }}
            </p>
          </div>
          <div
            v-for="warning in capabilityWarnings"
            :key="warning.label"
            role="alert"
            class="rounded-md border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm"
          >
            <p class="font-medium text-amber-700">
              {{
                $t('page.monitor.cache.capabilityWarning', {
                  name: warning.label,
                })
              }}
            </p>
            <p class="mt-0.5 text-xs text-amber-700/80">
              {{ warning.reason }}
            </p>
          </div>
        </section>

        <!-- 诊断结果仅在显式加载后展示，避免页面进入时执行高成本命令。 -->
        <div class="grid grid-cols-2 gap-4">
          <div v-if="diagnosticsLoaded" class="col-span-2">
            <div class="rounded-xl border border-border bg-card p-4">
              <h4 class="mb-3 text-sm font-semibold text-foreground">
                {{ $t('page.monitor.cache.businessChartTitle') }}
              </h4>
              <BusinessCacheChart :stats="stats" />
            </div>
          </div>
          <BusinessStatsCard v-if="diagnosticsLoaded" :stats="stats" />
          <LocalStatsCard v-if="diagnosticsLoaded" :stats="stats" />
          <RedisInfoCard
            v-if="diagnosticsLoaded"
            :redis-info="stats.redisInfo ?? {}"
          />

          <!-- 键搜索：全宽独立一行 -->
          <div v-if="diagnosticsLoaded" class="col-span-2">
            <KeySearchCard
              v-model:show-detail="showKeyDetail"
              :key-search="keySearch"
              :key-detail="keyDetail"
              :clearing="clearing"
              :clearing-pattern="clearingPattern"
              :deleting-keys="deletingKeys"
              :search-pattern="searchPattern"
              :key-detail-loading="keyDetailLoading"
              :key-search-loading="keySearchLoading"
              @search="handleSearch"
              @detail="handleKeyDetail"
              @clear-key="handleClearKey"
              @clear-pattern="handleClearPattern"
              @delete-keys="handleDeleteKeys"
              @update:search-pattern="searchPattern = $event"
            />
          </div>

          <!-- 健康状态：全宽独立一行 -->
          <div v-if="diagnosticsLoaded" class="col-span-2">
            <HealthCard
              :auto-refresh="autoRefresh"
              :clearing="clearing"
              :clearing-all="clearingAll"
              :health="health"
              :stats="stats"
              @clear-all="handleClearAll"
              @clear-cache="handleClearCache"
              @refresh="fetchAll"
              @update:auto-refresh="autoRefresh = $event"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
