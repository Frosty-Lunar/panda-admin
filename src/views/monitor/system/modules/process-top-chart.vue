<script lang="ts" setup>
import type { SystemProcessApi } from '#/api/monitor/system';

import { computed } from 'vue';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

const props = defineProps<{
  processes: SystemProcessApi.Process[];
  sortByMemory: boolean;
}>();

const chart = skinChartColors;

interface ProcessMetricRow {
  accent: string;
  cpuUsage: number;
  displayName: string;
  label: string;
  memoryUsage: number;
  name: string;
  pid: number;
  rank: number;
  status: 'danger' | 'normal' | 'warning';
  threadCount: number;
  user: string;
  value: number;
}

const baseAccent = computed(() =>
  props.sortByMemory ? chart.accent(4) : chart.secondary,
);

function formatPercent(value?: number) {
  if (value === undefined || value === null || !Number.isFinite(value))
    return '-';
  if (value > 0 && value < 0.1) return '<0.1%';
  if (value < 10) return `${value.toFixed(1)}%`;
  return `${Math.round(value)}%`;
}

function normalizePercent(value: number | undefined) {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

function metricStatus(value: number): ProcessMetricRow['status'] {
  if (value >= 90) return 'danger';
  if (value >= 70) return 'warning';
  return 'normal';
}

function accentByStatus(status: ProcessMetricRow['status']) {
  if (status === 'danger') return chart.danger;
  if (status === 'warning') return chart.warning;
  return baseAccent.value;
}

function truncateName(value: string, maxLength = 24) {
  return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value;
}

const metricLabel = computed(() =>
  props.sortByMemory
    ? $t('page.monitor.system.processMemPercent')
    : $t('page.monitor.system.processCpuPercent'),
);

const rows = computed<ProcessMetricRow[]>(() => {
  const sortedProcesses = props.processes.toSorted((a, b) =>
    props.sortByMemory
      ? b.memoryUsage - a.memoryUsage
      : b.cpuUsage - a.cpuUsage,
  );

  return sortedProcesses.slice(0, 8).map((process, index) => {
    const value = normalizePercent(
      props.sortByMemory ? process.memoryUsage : process.cpuUsage,
    );
    const status = metricStatus(value);
    const displayName = truncateName(process.name);

    return {
      accent: accentByStatus(status),
      cpuUsage: normalizePercent(process.cpuUsage),
      displayName,
      label: `${process.pid} · ${displayName}`,
      memoryUsage: normalizePercent(process.memoryUsage),
      name: process.name,
      pid: process.pid,
      rank: index + 1,
      status,
      threadCount: process.threadCount,
      user: process.user,
      value,
    };
  });
});

const leader = computed(() => rows.value[0]);

const maxValue = computed(() =>
  Math.max(1, ...rows.value.map(({ value }) => value)),
);

function barStyle(row: ProcessMetricRow): Record<string, string> {
  const width =
    row.value === 0 ? 0 : Math.max(8, (row.value / maxValue.value) * 100);

  return {
    background: `linear-gradient(90deg, ${row.accent}, ${row.accent}96)`,
    width: `${width}%`,
  };
}

function rankStyle(row: ProcessMetricRow): Record<string, string> {
  return {
    background: `${row.accent}14`,
    color: row.accent,
  };
}

function leaderCardStyle(): Record<string, string> {
  const accent = leader.value?.accent ?? baseAccent.value;

  return {
    borderColor: `${accent}2e`,
  };
}
</script>

<template>
  <div class="h-full min-h-[220px] w-full">
    <div
      v-if="rows.length === 0"
      class="flex h-full items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 text-sm text-secondary-foreground"
    >
      -
    </div>

    <div v-else class="grid h-full grid-cols-[260px_minmax(0,1fr)] gap-4">
      <div
        class="rounded-2xl border p-4 shadow-sm backdrop-blur"
        :style="leaderCardStyle()"
      >
        <div class="text-xs font-medium text-secondary-foreground">
          {{ metricLabel }} · Top 1
        </div>
        <div class="mt-3 text-3xl font-semibold tracking-tight text-foreground">
          {{ formatPercent(leader?.value ?? 0) }}
        </div>
        <div class="mt-2 truncate text-sm font-medium text-foreground">
          {{ leader?.name ?? '-' }}
        </div>
        <div
          class="mt-3 flex flex-wrap gap-2 text-xs text-secondary-foreground"
        >
          <span class="rounded-full bg-background/70 px-2 py-1">
            PID {{ leader?.pid ?? '-' }}
          </span>
          <span class="rounded-full bg-background/70 px-2 py-1">
            CPU {{ formatPercent(leader?.cpuUsage ?? 0) }}
          </span>
          <span class="rounded-full bg-background/70 px-2 py-1">
            MEM {{ formatPercent(leader?.memoryUsage ?? 0) }}
          </span>
        </div>
      </div>

      <div class="flex h-full flex-col justify-between gap-2 overflow-hidden">
        <div
          v-for="row in rows"
          :key="row.pid"
          class="grid grid-cols-[34px_minmax(150px,240px)_minmax(0,1fr)_48px] items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-muted/40"
        >
          <span
            class="inline-flex size-7 items-center justify-center rounded-full text-xs font-semibold"
            :style="rankStyle(row)"
          >
            {{ row.rank }}
          </span>
          <div class="min-w-0">
            <div
              class="truncate text-sm font-medium text-foreground"
              :title="row.name"
            >
              {{ row.displayName }}
            </div>
            <div class="text-xs text-secondary-foreground">
              PID {{ row.pid }} · {{ row.threadCount }} threads
            </div>
          </div>
          <div class="h-2.5 overflow-hidden rounded-full bg-muted">
            <div class="h-full rounded-full" :style="barStyle(row)"></div>
          </div>
          <div class="text-right text-sm font-semibold text-foreground">
            {{ formatPercent(row.value) }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
