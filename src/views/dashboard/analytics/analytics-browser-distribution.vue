<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import type { DashboardApi } from '#/api/dashboard';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

interface BrowserRow {
  metric: string;
  value: number;
}

const props = defineProps<{
  data?: DashboardApi.PieItem[];
}>();

const chartRef = ref<HTMLElement>();
const containerRef = ref<HTMLElement>();
const { renderG2Chart } = useG2Chart(chartRef);
const isVisible = useElementVisibility(containerRef);
const dash = skinChartColors;

function formatNumber(value: number) {
  return Math.round(value).toLocaleString();
}

function createRows(data: DashboardApi.PieItem[]): BrowserRow[] {
  return data
    .filter(({ value }) => Number.isFinite(value))
    .map(({ name: metric, value }) => ({ metric, value }));
}

/** 雷达图本身不带标签，图例承担名称、访问数与占比的完整读数 */
const legendRows = computed(() => {
  const rows = (props.data ?? []).filter(
    ({ value }) => Number.isFinite(value) && value > 0,
  );
  const total = rows.reduce((sum, { value }) => sum + value, 0);
  return rows
    .toSorted((a, b) => b.value - a.value)
    .map(({ name, value }) => ({
      name,
      percent: total === 0 ? 0 : Math.round((value / total) * 1000) / 10,
      value,
    }));
});

function getChartOptions(data: DashboardApi.PieItem[]): G2ChartOptions {
  return {
    axis: {
      x: {
        grid: true,
        gridLineDash: [4, 4],
        gridLineWidth: 1,
        labelAutoHide: false,
        labelAutoRotate: false,
        labelFontSize: 11,
        labelSpacing: 8,
        line: false,
        tick: false,
        title: false,
      },
      y: {
        grid: true,
        gridConnect: 'line',
        gridLineWidth: 1,
        label: false,
        line: false,
        tick: false,
        tickCount: 4,
        title: false,
        zIndex: 0,
      },
    },
    children: [
      {
        encode: { x: 'metric', y: 'value' },
        style: { fill: dash.primary, fillOpacity: 0.16 },
        tooltip: false,
        type: 'area',
      },
      {
        encode: { x: 'metric', y: 'value' },
        style: { stroke: dash.primary, lineWidth: 2.2 },
        tooltip: {
          items: [
            {
              channel: 'y',
              valueFormatter: (value: number) => formatNumber(value),
            },
          ],
          title: 'metric',
        },
        type: 'line',
      },
      {
        encode: { x: 'metric', y: 'value' },
        style: { fill: dash.primary, r: 3 },
        tooltip: false,
        type: 'point',
      },
    ],
    coordinate: {
      outerRadius: 0.76,
      type: 'polar',
    },
    data: createRows(data),
    scale: {
      x: {
        padding: 0.5,
        type: 'point',
      },
      y: {
        nice: true,
        zero: true,
      },
    },
    theme: {
      type: 'classic' as const,
      view: { viewFill: 'transparent' },
    },
    type: 'view',
  };
}

watch(
  [() => props.data, isVisible],
  ([data, visible]) => {
    if (!data || !visible) return;
    void renderG2Chart(getChartOptions(data));
  },
  { immediate: true },
);
</script>

<template>
  <div
    ref="containerRef"
    class="flex h-full min-h-[340px] w-full flex-col gap-2"
  >
    <div ref="chartRef" class="min-h-[210px] flex-1 w-full"></div>
    <div
      v-if="legendRows.length > 0"
      class="grid shrink-0 grid-cols-2 gap-x-3 gap-y-1"
    >
      <div
        v-for="item in legendRows"
        :key="item.name"
        class="flex min-w-0 items-center gap-1.5 py-0.5"
      >
        <span
          class="size-1.5 shrink-0 rounded-full"
          :style="{ backgroundColor: dash.primary }"
        ></span>
        <span class="min-w-0 flex-1 truncate text-xs text-foreground">
          {{ item.name }}
        </span>
        <span class="shrink-0 text-[11px] tabular-nums text-muted-foreground">
          {{ formatNumber(item.value) }} · {{ item.percent }}%
        </span>
      </div>
    </div>
    <div
      v-else
      class="flex flex-1 items-center justify-center py-2 text-xs text-muted-foreground"
    >
      {{ $t('page.dashboard.analytics.noData') }}
    </div>
  </div>
</template>
