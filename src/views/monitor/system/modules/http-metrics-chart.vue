<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { skinChartColors } from '#/utils/skin-chart-colors';

const props = defineProps<{
  avgDurationHistory: number[];
  errorHistory: number[];
  requestHistory: number[];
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

function normalizeValue(value: number | undefined) {
  if (value === undefined || !Number.isFinite(value)) return 0;
  return Math.max(0, value);
}

function metricRows(
  metric: string,
  values: number[],
  labels: string[],
): MetricRow[] {
  return labels.map((time, index) => ({
    metric,
    time,
    value: normalizeValue(values[index]),
  }));
}

const rows = computed<MetricRow[]>(() => [
  ...metricRows('Requests', props.requestHistory, props.timeLabels),
  ...metricRows('Errors', props.errorHistory, props.timeLabels),
  ...metricRows('AvgDurationMs', props.avgDurationHistory, props.timeLabels),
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
              valueFormatter: (value: number) =>
                Number.isInteger(value)
                  ? `${value}`
                  : `${Math.round(value * 100) / 100}`,
            },
          ],
          title: 'time',
        },
        type: 'line',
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
        domain: ['Requests', 'Errors', 'AvgDurationMs'],
        range: chart.range('secondary', 'danger', 'warning'),
      },
      y: {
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
