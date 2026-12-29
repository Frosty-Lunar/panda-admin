<script lang="ts" setup>
import type {
  HealthGroupData,
  HealthIndicatorItem,
} from './modules/component-health.vue';
import type { FsMeterRow } from './modules/resource-capacity.vue';

import { computed, ref } from 'vue';

import { LoaderCircle } from '@panda-core/icons';
import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@panda-core/shadcn-ui';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

import {
  formatBytes,
  formatMetricCount,
  formatMetricMillis,
  formatPercent,
  formatUptime,
  useMonitorData,
} from './composables/use-monitor-data';
import ComponentHealth from './modules/component-health.vue';
import HealthHero from './modules/health-hero.vue';
import HttpMetricsChart from './modules/http-metrics-chart.vue';
import JvmReadings from './modules/jvm-readings.vue';
import PerformanceChart from './modules/performance-chart.vue';
import ProcessTopChart from './modules/process-top-chart.vue';
import ResourceCapacity from './modules/resource-capacity.vue';
import SparkTile from './modules/spark-tile.vue';

const chart = skinChartColors;

const {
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
} = useMonitorData();

function formatClock(iso?: string) {
  if (!iso) return undefined;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

const refreshTime = computed(() => formatClock(summary.value?.lastUpdatedAt));

const cpuCores = computed(
  () =>
    summary.value?.overview?.cpuCores ??
    summary.value?.server?.cpu?.logicalProcessors,
);

const metaLine = computed(() => {
  const overview = summary.value?.overview;
  if (!overview) return '-';
  const osLine = [overview.osName, overview.osArch].filter(Boolean).join(' ');
  return (
    [overview.hostname, osLine, overview.cpuModel]
      .filter(Boolean)
      .join(' · ') || '-'
  );
});

const uptimeLabel = computed(() =>
  formatUptime(
    summary.value?.application?.processUptimeMillis ??
      summary.value?.runtime?.uptimeMillis ??
      summary.value?.overview?.jvmUptimeMillis,
  ),
);

const bootTime = computed(() => summary.value?.runtime?.bootTime);

const httpMaxDuration = computed(
  () => summary.value?.application?.httpMaxDurationMillis ?? 0,
);

const failedSections = computed(() => {
  const current = summary.value;
  if (!current) return [] as string[];
  const failed: string[] = [];
  for (const key of [
    'overview',
    'runtime',
    'server',
    'performance',
    'application',
    'storage',
    'network',
  ] as const) {
    const section = current[key] as undefined | { errorMessage?: string };
    if (section?.errorMessage) {
      failed.push(`${key}: ${section.errorMessage}`);
    }
  }
  return failed;
});

type ItemStatus = HealthIndicatorItem['status'];

function usageStatus(value?: number): ItemStatus {
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return 'warn';
  }
  if (value >= 90) return 'danger';
  if (value > 75) return 'warn';
  return 'ok';
}

function worstStatus(statuses: ItemStatus[]): ItemStatus {
  if (statuses.includes('danger')) return 'danger';
  if (statuses.includes('warn')) return 'warn';
  return 'ok';
}

const statusTexts = computed<Record<ItemStatus, string>>(() => ({
  danger: $t('page.monitor.system.statusDanger'),
  ok: $t('page.monitor.system.statusOk'),
  warn: $t('page.monitor.system.statusWarn'),
}));

const healthGroups = computed<HealthGroupData[]>(() => {
  const storageSection = summary.value?.storage;
  const serverMemory = summary.value?.server?.memory;
  const overview = summary.value?.overview;
  const interfaces = summary.value?.network?.interfaces ?? [];
  const application = summary.value?.application;
  const texts = statusTexts.value;

  const storageUsage = storageSection?.usage ?? diskUsage.value;
  const storageStatus = usageStatus(storageUsage);
  const memoryStatus = usageStatus(memoryUsage.value);
  const networkStatus: ItemStatus = interfaces.length > 0 ? 'ok' : 'warn';
  const heapStatus = usageStatus(jvmMemoryUsage.value);

  const dependencyItems: HealthIndicatorItem[] = [
    {
      detail: `${formatBytes(storageSection?.usedBytes)} / ${formatBytes(storageSection?.totalBytes)}`,
      icon: 'lucide:hard-drive',
      label: $t('page.monitor.system.diskSpace'),
      status: storageStatus,
      statusText: texts[storageStatus],
    },
    {
      detail: `${formatBytes(overview?.usedMemoryBytes)} / ${formatBytes(serverMemory?.total ?? overview?.totalMemoryBytes)}`,
      icon: 'lucide:memory-stick',
      label: $t('page.monitor.system.hostMemoryLabel'),
      status: memoryStatus,
      statusText: texts[memoryStatus],
    },
    {
      detail:
        interfaces.length > 0
          ? `${interfaces.length} · ${interfaces[0]?.ipv4?.[0] ?? '-'}`
          : '-',
      icon: 'lucide:network',
      label: $t('page.monitor.system.networkTitle'),
      status: networkStatus,
      statusText: texts[networkStatus],
    },
  ];

  const processCount =
    processes.value.length > 0
      ? processes.value.length
      : (summary.value?.runtime?.processCount ?? 0);
  const processStatus: ItemStatus = processCount > 0 ? 'ok' : 'warn';

  const applicationItems: HealthIndicatorItem[] = [
    {
      detail: String(processCount),
      icon: 'lucide:server',
      label: $t('page.monitor.system.serviceProcess'),
      status: processStatus,
      statusText:
        processCount > 0
          ? $t('page.monitor.system.serviceRunning')
          : texts.warn,
    },
    {
      detail: `${formatBytes(application?.jvmHeapUsedBytes)} / ${formatBytes(application?.jvmHeapMaxBytes)}`,
      icon: 'lucide:layers',
      label: $t('page.monitor.system.jvmHeapUsage'),
      status: heapStatus,
      statusText: texts[heapStatus],
    },
  ];

  function summarize(items: HealthIndicatorItem[]) {
    const okCount = items.filter((item) => item.status === 'ok').length;
    return $t('page.monitor.system.healthSummary', {
      ok: okCount,
      total: items.length,
    });
  }

  return [
    {
      items: dependencyItems,
      summary: summarize(dependencyItems),
      summaryStatus: worstStatus(dependencyItems.map((item) => item.status)),
      title: $t('page.monitor.system.dependencySection'),
    },
    {
      items: applicationItems,
      summary: summarize(applicationItems),
      summaryStatus: worstStatus(applicationItems.map((item) => item.status)),
      title: $t('page.monitor.system.applicationStatusSection'),
    },
  ];
});

const rpsHistory = computed(() => {
  const counts = httpRequestHistory.value;
  if (counts.length === 0) return [] as number[];
  const seconds = Math.max(refreshInterval.value / 1000, 1);
  const series: number[] = [0];
  for (let index = 1; index < counts.length; index += 1) {
    series.push(
      Math.max(0, (counts[index] ?? 0) - (counts[index - 1] ?? 0)) / seconds,
    );
  }
  return series;
});

const rpsLatest = computed(() => {
  const history = rpsHistory.value;
  return history.length > 1 ? (history[history.length - 1] ?? 0) : undefined;
});

function usageTileColor(value?: number) {
  if ((value ?? 0) >= 90) return chart.danger;
  if ((value ?? 0) >= 75) return chart.warning;
  return chart.primary;
}

function formatRps(value: number) {
  return value.toFixed(1);
}

const memoryUsed = computed(() => summary.value?.overview?.usedMemoryBytes);
const memoryTotal = computed(
  () =>
    summary.value?.server?.memory?.total ??
    summary.value?.overview?.totalMemoryBytes,
);

const fsRows = computed<FsMeterRow[]>(() =>
  (summary.value?.storage?.fileSystems ?? []).map((fileSystem, index) => ({
    detail: [
      formatBytes(fileSystem.usableSpace),
      formatBytes(fileSystem.totalSpace),
    ]
      .join(' / ')
      .replace(/^- \/ -$/, '-'),
    label: fileSystem.mount ?? fileSystem.name ?? `#${index + 1}`,
    usage: fileSystem.usage ?? 0,
  })),
);

interface ProfileItem {
  label: string;
  value: string;
}

const nodeItems = computed<ProfileItem[]>(() => {
  const overview = summary.value?.overview;
  const server = summary.value?.server;
  const runtime = summary.value?.runtime;
  const items: ProfileItem[] = [
    {
      label: $t('page.monitor.system.hostname'),
      value: overview?.hostname ?? '-',
    },
    {
      label: $t('page.monitor.system.os'),
      value:
        [overview?.osName, overview?.osVersion, overview?.osArch]
          .filter(Boolean)
          .join(' ') || '-',
    },
    {
      label: $t('page.monitor.system.cpuModel'),
      value: server?.cpu?.name ?? overview?.cpuModel ?? '-',
    },
    {
      label: $t('page.monitor.system.totalMemory'),
      value: formatBytes(memoryTotal.value),
    },
    {
      label: $t('page.monitor.system.uptime'),
      value: formatUptime(runtime?.uptimeMillis),
    },
    {
      label: $t('page.monitor.system.jvmName'),
      value: runtime?.jvmName ?? overview?.jvmName ?? '-',
    },
  ];
  const motherboard = server?.motherboard?.model;
  if (motherboard) {
    items.push({
      label: $t('page.monitor.system.motherboardModel'),
      value: motherboard,
    });
  }
  const jvmVersion = runtime?.jvmVersion ?? overview?.jvmVersion;
  if (jvmVersion) {
    items.push({
      label: $t('page.monitor.system.jvmVersion'),
      value: jvmVersion,
    });
  }
  return items;
});

const sortByMemory = ref(false);
const displayProcesses = computed(() =>
  sortByMemory.value
    ? [...processes.value].toSorted((a, b) => b.memoryUsage - a.memoryUsage)
    : processes.value,
);

function formatProcessPercent(value?: number) {
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return '-';
  }
  if (value > 0 && value < 0.1) return '<0.1%';
  if (value < 10) return `${value.toFixed(1)}%`;
  return `${Math.round(value)}%`;
}

function usageColor(value: number) {
  return chart.usageLevel(value, 80, 50);
}
</script>

<template>
  <div class="relative space-y-4 p-4">
    <!-- 首屏加载遮罩：已有数据时不遮挡，避免自动刷新时整页闪烁 -->
    <div
      v-if="loading && !summary"
      class="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-background/60"
      role="status"
    >
      <LoaderCircle class="size-6 animate-spin text-muted-foreground" />
    </div>

    <div class="space-y-4">
      <HealthHero
        v-model:auto-refresh="autoRefresh"
        v-model:refresh-interval="refreshInterval"
        :boot-time="bootTime"
        :collected-at="refreshTime"
        :http-avg-duration="httpAvgDurationMillis"
        :http-errors="httpErrorCount"
        :http-max-duration="httpMaxDuration"
        :http-requests="httpRequestCount"
        :loading="loading"
        :meta-line="metaLine"
        :uptime-label="uptimeLabel"
        @refresh="fetchSummary"
      />

      <div
        v-if="failedSections.length"
        class="flex gap-2 rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        role="alert"
      >
        <div class="min-w-0">
          <p class="font-medium">
            {{ $t('page.monitor.system.sectionLoadFailed') }}
          </p>
          <p class="mt-0.5 break-words text-xs">
            {{ failedSections.join(' · ') }}
          </p>
        </div>
      </div>

      <ComponentHealth :groups="healthGroups" />

      <div class="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <SparkTile
          :color="usageTileColor(cpuUsage)"
          :data="cpuHistory"
          :hint="
            cpuCores
              ? $t('page.monitor.system.cpuCoresUnit', { count: cpuCores })
              : ''
          "
          :labels="timeLabels"
          :title="$t('page.monitor.system.cpuUsage')"
          :value="formatPercent(cpuUsage)"
          :value-formatter="formatPercent"
        />
        <SparkTile
          :color="usageTileColor(jvmMemoryUsage)"
          :data="jvmHistory"
          :hint="`${formatBytes(summary?.application?.jvmHeapUsedBytes)} / ${formatBytes(summary?.application?.jvmHeapMaxBytes)}`"
          :labels="timeLabels"
          :title="$t('page.monitor.system.jvmHeapUsage')"
          :value="formatPercent(jvmMemoryUsage)"
          :value-formatter="formatPercent"
        />
        <SparkTile
          :color="chart.primary"
          :data="rpsHistory"
          :hint="
            $t('page.monitor.system.totalRequestsHint', {
              count: formatMetricCount(httpRequestCount),
            })
          "
          :labels="timeLabels"
          :title="$t('page.monitor.system.requestsPerSec')"
          :value="rpsLatest === undefined ? '-' : formatRps(rpsLatest)"
          :value-formatter="formatRps"
        />
        <SparkTile
          :color="chart.secondary"
          :data="httpAvgDurationHistory"
          :hint="
            $t('page.monitor.system.recentMaxHint', {
              value: formatMetricMillis(httpMaxDuration),
            })
          "
          :labels="timeLabels"
          :title="$t('page.monitor.system.httpAvgDuration')"
          :value="formatMetricMillis(httpAvgDurationMillis)"
          :value-formatter="formatMetricMillis"
        />
      </div>

      <div class="grid gap-4 xl:grid-cols-3">
        <section
          class="rounded-xl border border-border bg-card p-4 xl:col-span-2"
        >
          <h3 class="text-sm font-semibold text-foreground">
            {{ $t('page.monitor.system.performanceTitle') }}
          </h3>
          <div class="mt-2 h-60">
            <PerformanceChart
              :cpu-history="cpuHistory"
              :disk-history="diskHistory"
              :jvm-history="jvmHistory"
              :memory-history="memoryHistory"
              :time-labels="timeLabels"
            />
          </div>
        </section>
        <ResourceCapacity
          :disk-total="summary?.storage?.totalBytes"
          :disk-usage="diskUsage"
          :disk-used="summary?.storage?.usedBytes"
          :file-systems="fsRows"
          :load1m="summary?.performance?.loadAverage1m"
          :load5m="summary?.performance?.loadAverage5m"
          :load15m="summary?.performance?.loadAverage15m"
          :memory-total="memoryTotal"
          :memory-usage="memoryUsage"
          :memory-used="memoryUsed"
          :swap-total="summary?.server?.memory?.swapTotal"
          :swap-used="summary?.server?.memory?.swapUsed"
        />
      </div>

      <div class="grid gap-4 xl:grid-cols-3">
        <section
          class="rounded-xl border border-border bg-card p-4 xl:col-span-2"
        >
          <div class="flex items-center justify-between gap-3">
            <h3 class="text-sm font-semibold text-foreground">
              {{ $t('page.monitor.system.httpMetricsTitle') }}
            </h3>
            <span class="text-[11px] tabular-nums text-muted-foreground">
              {{ $t('page.monitor.system.httpErrorRate') }}
              {{ formatPercent(httpErrorRate) }}
            </span>
          </div>
          <div class="mt-2 h-52">
            <HttpMetricsChart
              :avg-duration-history="httpAvgDurationHistory"
              :error-history="httpErrorHistory"
              :request-history="httpRequestHistory"
              :time-labels="timeLabels"
            />
          </div>
        </section>
        <JvmReadings
          :application="summary?.application"
          :runtime="summary?.runtime"
        />
      </div>

      <section class="rounded-xl border border-border bg-card p-4">
        <h3 class="text-sm font-semibold text-foreground">
          {{ $t('page.monitor.system.nodeProfileTitle') }}
        </h3>
        <dl class="mt-3 grid grid-cols-1 gap-y-2.5 sm:grid-cols-2 sm:gap-x-4">
          <div v-for="item in nodeItems" :key="item.label" class="min-w-0">
            <dt class="text-[11px] text-muted-foreground">
              {{ item.label }}
            </dt>
            <dd
              class="mt-0.5 truncate text-xs font-medium text-foreground"
              :title="item.value"
            >
              {{ item.value }}
            </dd>
          </div>
        </dl>
      </section>

      <section class="rounded-xl border border-border bg-card p-4">
        <div class="flex items-center justify-between gap-3">
          <h3 class="text-sm font-semibold text-foreground">
            {{ $t('page.monitor.system.processTopTitle') }}
          </h3>
          <Button
            :aria-pressed="sortByMemory"
            size="sm"
            type="button"
            :variant="sortByMemory ? 'default' : 'outline'"
            @click="sortByMemory = !sortByMemory"
          >
            {{
              $t(
                sortByMemory
                  ? 'page.monitor.system.processSortByMemory'
                  : 'page.monitor.system.processSortByCpu',
              )
            }}
          </Button>
        </div>
        <div class="mt-3 h-[220px]">
          <ProcessTopChart
            :processes="processes"
            :sort-by-memory="sortByMemory"
          />
        </div>
        <div class="mt-3 overflow-x-auto" style="max-height: 280px">
          <Table v-if="displayProcesses.length > 0" class="w-full text-sm">
            <TableHeader class="sticky top-0 bg-card">
              <TableRow class="border-b border-border">
                <TableHead
                  class="px-2 py-1.5 text-left text-xs font-medium text-secondary-foreground"
                >
                  {{ $t('page.monitor.system.processPid') }}
                </TableHead>
                <TableHead
                  class="px-2 py-1.5 text-left text-xs font-medium text-secondary-foreground"
                >
                  {{ $t('page.monitor.system.processName') }}
                </TableHead>
                <TableHead
                  class="px-2 py-1.5 text-left text-xs font-medium text-secondary-foreground"
                >
                  {{ $t('page.monitor.system.processUser') }}
                </TableHead>
                <TableHead
                  class="px-2 py-1.5 text-right text-xs font-medium text-secondary-foreground"
                >
                  {{ $t('page.monitor.system.processCpuPercent') }}
                </TableHead>
                <TableHead
                  class="px-2 py-1.5 text-right text-xs font-medium text-secondary-foreground"
                >
                  {{ $t('page.monitor.system.processMemPercent') }}
                </TableHead>
                <TableHead
                  class="px-2 py-1.5 text-right text-xs font-medium text-secondary-foreground"
                >
                  {{ $t('page.monitor.system.processThreadCount') }}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="proc in displayProcesses"
                :key="proc.pid"
                class="border-b border-border last:border-0"
              >
                <TableCell class="px-2 py-1.5 tabular-nums">
                  {{ proc.pid }}
                </TableCell>
                <TableCell
                  class="max-w-[120px] truncate px-2 py-1.5"
                  :title="proc.name"
                >
                  {{ proc.name }}
                </TableCell>
                <TableCell class="px-2 py-1.5">{{ proc.user }}</TableCell>
                <TableCell
                  class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  :style="{ color: usageColor(proc.cpuUsage) }"
                >
                  {{ formatProcessPercent(proc.cpuUsage) }}
                </TableCell>
                <TableCell
                  class="px-2 py-1.5 text-right font-semibold tabular-nums"
                  :style="{ color: usageColor(proc.memoryUsage) }"
                >
                  {{ formatProcessPercent(proc.memoryUsage) }}
                </TableCell>
                <TableCell class="px-2 py-1.5 text-right tabular-nums">
                  {{ proc.threadCount }}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </section>
    </div>
  </div>
</template>
