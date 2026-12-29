<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

const props = withDefaults(
  defineProps<{
    color?: string;
    data: number[];
    hint?: string;
    labels: string[];
    title: string;
    value: string;
    valueFormatter?: (value: number) => string;
  }>(),
  {
    color: '',
    hint: '',
    valueFormatter: undefined,
  },
);

const chartRef = ref<HTMLElement>();
const containerRef = ref<HTMLElement>();
const { renderG2Chart } = useG2Chart(chartRef);
const isVisible = useElementVisibility(containerRef);

interface SparkRow {
  time: string;
  value: number;
}

function formatValue(value: number) {
  if (props.valueFormatter) return props.valueFormatter(value);
  return `${Math.round(value)}`;
}

const rows = computed<SparkRow[]>(() =>
  props.labels.map((time, index) => ({
    time,
    value: Math.max(0, props.data[index] ?? 0),
  })),
);

function getChartOptions(data: SparkRow[]): G2ChartOptions {
  const color = props.color;

  return {
    axis: {
      x: {
        labelFilter: (_datum: string, index: number) => {
          const total = rows.value.length;
          const stride = Math.max(1, Math.ceil(total / 4));
          return index === total - 1 || index % stride === 0;
        },
        labelFontSize: 10,
        labelFormatter: (value: string) => value.slice(0, 5),
        title: false,
      },
      y: {
        grid: true,
        labelFontSize: 10,
        labelFormatter: (value: number) => formatValue(value),
        tickCount: 2,
        title: false,
      },
    },
    children: [
      {
        encode: { shape: 'smooth', x: 'time', y: 'value' },
        style: { fill: color, fillOpacity: 0.1 },
        tooltip: false,
        type: 'area',
      },
      {
        encode: { shape: 'smooth', x: 'time', y: 'value' },
        style: { lineWidth: 2, stroke: color },
        tooltip: {
          items: [
            {
              channel: 'y',
              valueFormatter: (value: number) => formatValue(value),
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
    legend: false,
    scale: {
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
    if (!visible || newRows.length === 0) return;
    void renderG2Chart(getChartOptions(newRows));
  },
  { immediate: true },
);
</script>

<template>
  <div class="rounded-xl border border-border bg-card p-4">
    <div class="text-xs text-muted-foreground">{{ title }}</div>
    <div
      class="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground"
    >
      {{ value }}
    </div>
    <div
      v-if="hint"
      class="mt-0.5 truncate text-[11px] text-muted-foreground tabular-nums"
    >
      {{ hint }}
    </div>
    <div ref="containerRef" class="mt-2 h-14 w-full">
      <div
        v-if="rows.length === 0"
        class="flex h-full items-center text-xs text-muted-foreground"
      >
        -
      </div>
      <div v-show="rows.length > 0" ref="chartRef" class="h-full w-full"></div>
    </div>
  </div>
</template>
