<script lang="ts" setup>
import { computed } from 'vue';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

import { formatBytes } from '../composables/use-monitor-data';

export interface FsMeterRow {
  detail: string;
  label: string;
  usage: number;
}

const props = withDefaults(
  defineProps<{
    diskTotal?: number;
    diskUsage?: number;
    diskUsed?: number;
    fileSystems?: FsMeterRow[];
    load15m?: number;
    load1m?: number;
    load5m?: number;
    memoryTotal?: number;
    memoryUsage?: number;
    memoryUsed?: number;
    swapTotal?: number;
    swapUsed?: number;
  }>(),
  {
    diskTotal: 0,
    diskUsage: 0,
    diskUsed: 0,
    fileSystems: () => [],
    load15m: 0,
    load1m: 0,
    load5m: 0,
    memoryTotal: 0,
    memoryUsage: 0,
    memoryUsed: 0,
    swapTotal: 0,
    swapUsed: 0,
  },
);

const chart = skinChartColors;

function meterColor(usage?: number) {
  return chart.usageLevel(usage ?? 0, 90, 75);
}

function barStyle(usage?: number): Record<string, string> {
  return {
    background: meterColor(usage),
    width: `${Math.min(100, Math.max(0, usage ?? 0))}%`,
  };
}

function formatLoad(value?: number) {
  if (value === undefined || value === null || !Number.isFinite(value))
    return '-';
  return value.toFixed(2);
}

const memoryDetail = computed(() =>
  props.memoryUsed === undefined && props.memoryTotal === undefined
    ? '-'
    : `${formatBytes(props.memoryUsed)} / ${formatBytes(props.memoryTotal)}`,
);
const diskDetail = computed(() =>
  props.diskUsed === undefined && props.diskTotal === undefined
    ? '-'
    : `${formatBytes(props.diskUsed)} / ${formatBytes(props.diskTotal)}`,
);

function percentText(usage?: number) {
  if (usage === undefined || usage === null || !Number.isFinite(usage)) {
    return '-';
  }
  return `${Math.round(usage)}%`;
}
const swapDetail = computed(
  () => `${formatBytes(props.swapUsed)} / ${formatBytes(props.swapTotal)}`,
);
</script>

<template>
  <div class="flex h-full flex-col rounded-xl border border-border bg-card p-4">
    <h3 class="text-sm font-semibold text-foreground">
      {{ $t('page.monitor.system.resourceCapacityTitle') }}
    </h3>

    <div class="mt-3 space-y-4">
      <div>
        <div class="flex items-baseline justify-between text-xs">
          <span class="text-secondary-foreground">
            {{ $t('page.monitor.system.physicalMemoryLabel') }}
          </span>
          <span class="font-semibold tabular-nums text-foreground">
            {{ percentText(memoryUsage) }}
          </span>
        </div>
        <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div class="h-full rounded-full" :style="barStyle(memoryUsage)"></div>
        </div>
        <div class="mt-1 text-[11px] tabular-nums text-muted-foreground">
          {{ memoryDetail }}
        </div>
      </div>

      <div>
        <div class="flex items-baseline justify-between text-xs">
          <span class="text-secondary-foreground">
            {{ $t('page.monitor.system.diskSpace') }}
          </span>
          <span class="font-semibold tabular-nums text-foreground">
            {{ percentText(diskUsage) }}
          </span>
        </div>
        <div class="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div class="h-full rounded-full" :style="barStyle(diskUsage)"></div>
        </div>
        <div class="mt-1 text-[11px] tabular-nums text-muted-foreground">
          {{ diskDetail }}
        </div>
      </div>

      <div v-if="fileSystems.length > 0" class="space-y-1.5">
        <div
          v-for="fs in fileSystems"
          :key="fs.label"
          class="flex items-center gap-2"
        >
          <span
            class="w-24 flex-none truncate text-xs text-secondary-foreground"
            :title="fs.label"
          >
            {{ fs.label }}
          </span>
          <div
            class="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
          >
            <div class="h-full rounded-full" :style="barStyle(fs.usage)"></div>
          </div>
          <span
            class="w-9 flex-none text-right text-[11px] tabular-nums text-secondary-foreground"
          >
            {{ Math.round(fs.usage) }}%
          </span>
        </div>
      </div>
    </div>

    <div class="mt-3 space-y-2 border-t border-border pt-3 text-xs">
      <div class="flex items-center justify-between gap-3">
        <span class="text-secondary-foreground">
          {{ $t('page.monitor.system.loadAverageShort') }}
        </span>
        <span class="tabular-nums font-medium text-foreground">
          {{ formatLoad(load1m) }} / {{ formatLoad(load5m) }} /
          {{ formatLoad(load15m) }}
        </span>
      </div>
      <div v-if="swapTotal" class="flex items-center justify-between gap-3">
        <span class="text-secondary-foreground">
          {{ $t('page.monitor.system.swapTotal') }}
        </span>
        <span class="tabular-nums font-medium text-foreground">
          {{ swapDetail }}
        </span>
      </div>
    </div>
  </div>
</template>
