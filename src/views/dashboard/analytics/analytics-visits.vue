<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import type { DashboardApi } from '#/api/dashboard';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

interface SummaryCard {
  accent: string;
  helper: string;
  label: string;
  value: string;
}

interface VisitRow {
  period: string;
  value: number;
}

const props = defineProps<{
  data?: DashboardApi.TimeSeriesItem[];
}>();

const dash = skinChartColors;
const MONTHLY_VISITS_COLOR = dash.primary;
const VISIT_TREND_COLOR = dash.secondary;
const MONTHLY_AVERAGE_COLOR = dash.warning;

const chartRef = ref<HTMLElement>();
const containerRef = ref<HTMLDivElement>();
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

function createRows(data: DashboardApi.TimeSeriesItem[]): VisitRow[] {
  return data.map(({ period, value }) => ({ period, value }));
}

const summaryCards = computed<SummaryCard[]>(() => {
  const data = props.data ?? [];
  const values = data.map(({ value }) => value);
  const total = sumValues(values);
  const average = values.length === 0 ? 0 : total / values.length;
  let peakIndex = 0;
  for (let index = 0; index < values.length; index += 1) {
    const value = values[index] ?? 0;
    if (value > (values[peakIndex] ?? 0)) {
      peakIndex = index;
    }
  }
  const lastValue = values.at(-1) ?? 0;
  const previousValue = values.at(-2) ?? 0;
  const delta = lastValue - previousValue;
  const deltaRate = percentage(Math.abs(delta), previousValue);
  const deltaPrefix = delta > 0 ? '+' : '';

  return [
    {
      accent: MONTHLY_VISITS_COLOR,
      helper: $t('page.dashboard.analytics.monthlyVisits'),
      label: $t('page.dashboard.analytics.totalVisitCount'),
      value: formatNumber(total),
    },
    {
      accent: MONTHLY_AVERAGE_COLOR,
      helper: $t('page.dashboard.analytics.avgPerMonth'),
      label: $t('page.dashboard.analytics.visits'),
      value: formatNumber(average),
    },
    {
      accent: VISIT_TREND_COLOR,
      helper: formatNumber(values[peakIndex] ?? 0),
      label: $t('page.dashboard.analytics.peakMonth'),
      value: data[peakIndex]?.period ?? '-',
    },
    {
      accent: delta >= 0 ? dash.success : dash.danger,
      helper: `${deltaRate}% ${$t('page.dashboard.analytics.comparedLastMonth')}`,
      label: $t('page.dashboard.analytics.monthOverMonth'),
      value: `${deltaPrefix}${formatNumber(delta)}`,
    },
  ];
});

function getChartOptions(
  newData: DashboardApi.TimeSeriesItem[],
): G2ChartOptions {
  const visitsLabel = $t('page.dashboard.analytics.monthlyVisits');

  return {
    axis: {
      x: {
        labelAutoHide: true,
        labelAutoRotate: false,
        labelFontSize: 11,
        title: false,
      },
      y: {
        grid: true,
        labelFormatter: (value: number) => formatNumber(value),
        tickCount: 5,
        title: false,
      },
    },
    data: createRows(newData),
    encode: {
      x: 'period',
      y: 'value',
    },
    scale: {
      y: {
        nice: true,
      },
    },
    style: {
      fill: MONTHLY_VISITS_COLOR,
      fillOpacity: 0.68,
      maxWidth: 48,
      radiusTopLeft: 10,
      radiusTopRight: 10,
    },
    theme: {
      type: 'classic' as const,
      view: {
        viewFill: 'transparent',
      },
    },
    tooltip: {
      items: [
        {
          field: 'value',
          name: visitsLabel,
          valueFormatter: (value: number) => formatNumber(value),
        },
      ],
      title: 'period',
    },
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
  <div ref="containerRef" class="space-y-4 bg-transparent">
    <div
      class="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-border/40 bg-transparent pb-3 xl:grid-cols-4"
    >
      <div v-for="card in summaryCards" :key="card.label" class="min-w-0">
        <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span
            class="size-1.5 shrink-0 rounded-full"
            :style="{ backgroundColor: card.accent }"
          ></span>
          <span class="truncate">{{ card.label }}</span>
        </div>
        <div class="mt-1 text-xl font-semibold tracking-tight text-foreground">
          {{ card.value }}
        </div>
        <div class="mt-0.5 truncate text-xs text-muted-foreground">
          {{ card.helper }}
        </div>
      </div>
    </div>

    <div ref="chartRef" class="h-[330px] w-full"></div>
  </div>
</template>
