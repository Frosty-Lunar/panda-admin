<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { skinChartColors } from '#/utils/skin-chart-colors';

const props = defineProps<{
  cpuHistory: number[];
  diskHistory: number[];
  jvmHistory: number[];
  memoryHistory: number[];
  timeLabels: string[];
}>();

const chart = skinChartColors;

interface MetricRow {
  metric: string;
  time: string;
  value: number;
}

const chartRef = ref<HTMLElement>();
const containerRef = ref<HTMLElement>();
const { renderG2Chart } = useG2Chart(chartRef);
const isVisible = useElementVisibility(containerRef);

function formatPercent(value: number) {
  return `${Math.round(value)}%`;
}

function normalizePercent(value: number | undefined) {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function metricRows(
  metric: string,
  values: number[],
  labels: string[],
): MetricRow[] {
  return labels.map((time, index) => ({
    metric,
    time,
    value: normalizePercent(values[index]),
  }));
}

const rows = computed<MetricRow[]>(() => [
  ...metricRows('CPU', props.cpuHistory, props.timeLabels),
  ...metricRows('HostMemory', props.memoryHistory, props.timeLabels),
  ...metricRows('JvmHeap', props.jvmHistory, props.timeLabels),
  ...metricRows('Disk', props.diskHistory, props.timeLabels),
]);

function getChartOptions(data: MetricRow[]): G2ChartOptions {
  return {
    axis: {
      x: {
        labelAutoHide: true,
        title: false,
      },
      y: {
        grid: true,
        labelFormatter: (value: number) => formatPercent(value),
        tickCount: 5,
        title: false,
      },
    },
    children: [
      {
        encode: { color: 'metric', shape: 'smooth', x: 'time', y: 'value' },
        style: { fillOpacity: 0.08 },
        tooltip: false,
        type: 'area',
      },
      {
        encode: { color: 'metric', shape: 'smooth', x: 'time', y: 'value' },
        style: { lineWidth: 2.4 },
        tooltip: {
          items: [
            {
              channel: 'y',
              valueFormatter: (value: number) => formatPercent(value),
            },
          ],
          title: 'time',
        },
        type: 'line',
      },
      {
        encode: { color: 'metric', x: 'time', y: 'value' },
        style: { lineWidth: 1.4, r: 2.4 },
        tooltip: false,
        type: 'point',
      },
    ],
    data,
    interaction: [
      {
        crosshairs: true,
        shared: true,
        type: 'tooltip',
      },
    ],
    legend: {
      color: {
        position: 'bottom',
      },
    },
    scale: {
      color: {
        domain: ['CPU', 'HostMemory', 'JvmHeap', 'Disk'],
        range: chart.range('secondary', 'success', 4, 'warning'),
      },
      y: {
        domain: [0, 100],
        nice: true,
      },
    },
    type: 'view',
  };
}

watch(
  [rows, isVisible],
  ([newRows, visible]) => {
    if (!visible) return;
    void renderG2Chart(getChartOptions(newRows));
  },
  { immediate: true },
);
</script>

<template>
  <div ref="containerRef" class="h-full w-full">
    <div ref="chartRef" class="h-full w-full"></div>
  </div>
</template>
