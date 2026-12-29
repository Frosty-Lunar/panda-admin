<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import type { DashboardApi } from '#/api/dashboard';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

interface LoginSystemRow {
  name: string;
  percent: number;
  rank: number;
  value: number;
}

interface SummaryItem {
  accent: string;
  helper: string;
  label: string;
  value: string;
}

const props = defineProps<{
  data?: DashboardApi.PieItem[];
}>();

const dash = skinChartColors;
const systemColors = dash.chartPalette;
const primarySystemColor = dash.primary;
const totalSystemColor = dash.warning;

const containerRef = ref<HTMLElement>();
const chartRef = ref<HTMLElement>();
const { renderG2Chart } = useG2Chart(chartRef);
const isVisible = useElementVisibility(containerRef);

function sumValues(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function formatNumber(value: number) {
  return Math.round(value).toLocaleString();
}

function percentage(value: number, total: number) {
  return total === 0 ? 0 : Math.round((value / total) * 1000) / 10;
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function createRows(newData: DashboardApi.PieItem[]): LoginSystemRow[] {
  const rows = newData.filter(({ value }) => value > 0);
  const total = sumValues(rows.map(({ value }) => value));

  return rows
    .toSorted((a, b) => b.value - a.value)
    .map((row, index) => ({
      ...row,
      percent: percentage(row.value, total),
      rank: index + 1,
    }));
}

const rankedRows = computed(() => (props.data ? createRows(props.data) : []));

const summaryItems = computed<SummaryItem[]>(() => {
  const rows = rankedRows.value;
  const top = rows[0];
  const total = sumValues(rows.map(({ value }) => value));

  return [
    {
      accent: primarySystemColor,
      helper: top ? formatPercent(top.percent) : '-',
      label: $t('page.dashboard.analytics.topLoginSystem'),
      value: top?.name ?? '-',
    },
    {
      accent: totalSystemColor,
      helper: $t('page.dashboard.analytics.loginSystemDistribution'),
      label: $t('page.dashboard.analytics.totalLoginCount'),
      value: formatNumber(total),
    },
  ];
});

function getRowColor(index: number) {
  return systemColors[index % systemColors.length] ?? dash.primary;
}

function getChartOptions(newData: DashboardApi.PieItem[]): G2ChartOptions {
  const systemLabel = $t('page.dashboard.analytics.loginSystem');
  const countLabel = $t('page.dashboard.analytics.loginTimes');
  const shareLabel = $t('page.dashboard.analytics.loginShare');
  const rows = createRows(newData);

  return {
    coordinate: {
      innerRadius: 0.62,
      outerRadius: 0.86,
      type: 'theta',
    },
    data: rows,
    encode: {
      color: 'name',
      y: 'value',
    },
    // 登录系统：标签改由底部图例承担
    labels: [],
    legend: false,
    scale: {
      color: {
        domain: rows.map(({ name }) => name),
        range: systemColors,
      },
    },
    style: {
      fillOpacity: 0.92,
      lineWidth: 2,
      radius: 12,
      stroke: dash.stroke,
    },
    tooltip: {
      items: [
        {
          field: 'name',
          name: systemLabel,
        },
        {
          field: 'value',
          name: countLabel,
          valueFormatter: (value: number) => formatNumber(value),
        },
        {
          field: 'percent',
          name: shareLabel,
          valueFormatter: (value: number) => formatPercent(value),
        },
      ],
      title: (datum: LoginSystemRow) => datum.name,
    },
    transform: [{ type: 'stackY' }],
    type: 'interval',
  };
}

watch(
  [() => props.data, isVisible],
  ([newData, visible]) => {
    if (!newData || !visible) return;
    void renderG2Chart(getChartOptions(newData));
  },
  { immediate: true },
);
</script>

<template>
  <div
    ref="containerRef"
    class="flex h-full min-h-[360px] w-full flex-col gap-3"
  >
    <div
      class="grid shrink-0 grid-cols-2 gap-x-4 gap-y-2 border-b border-border/40 pb-2"
    >
      <div v-for="item in summaryItems" :key="item.label" class="min-w-0">
        <div
          class="flex items-center gap-1.5 text-[11px] text-muted-foreground"
        >
          <span
            class="size-1.5 rounded-full"
            :style="{ backgroundColor: item.accent }"
          ></span>
          <span class="truncate">{{ item.label }}</span>
        </div>
        <div class="mt-0.5 truncate text-sm font-semibold text-foreground">
          {{ item.value }}
        </div>
        <div class="truncate text-[11px] text-muted-foreground">
          {{ item.helper }}
        </div>
      </div>
    </div>

    <div class="flex min-h-0 flex-1 flex-col gap-2">
      <div ref="chartRef" class="min-h-[200px] flex-1"></div>
      <div
        v-if="rankedRows.length > 0"
        class="grid shrink-0 grid-cols-2 gap-x-3 gap-y-1"
      >
        <div
          v-for="(item, index) in rankedRows"
          :key="item.name"
          class="flex min-w-0 items-center gap-1.5 py-0.5"
        >
          <span
            class="size-1.5 shrink-0 rounded-full"
            :style="{ backgroundColor: getRowColor(index) }"
          ></span>
          <span class="min-w-0 flex-1 truncate text-xs text-foreground">
            {{ item.name }}
          </span>
          <span class="shrink-0 text-[11px] tabular-nums text-muted-foreground">
            {{ formatNumber(item.value) }} · {{ formatPercent(item.percent) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
