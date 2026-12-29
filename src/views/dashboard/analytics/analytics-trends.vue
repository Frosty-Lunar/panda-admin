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

interface TrendRow {
  category: string;
  hour: string;
  value: number;
}

const props = defineProps<{
  data?: DashboardApi.TrendsData;
}>();

const dash = skinChartColors;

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

function createHourlyTotals(newData: DashboardApi.TrendsData) {
  const length = Math.max(
    newData.successData.length,
    newData.failedData.length,
  );

  return Array.from({ length }, (_, index) => {
    const failed = newData.failedData[index] ?? 0;
    const success = newData.successData[index] ?? 0;

    return {
      failed,
      hour: `${index}:00`,
      success,
      total: success + failed,
    };
  });
}

function createRows(newData: DashboardApi.TrendsData): TrendRow[] {
  const successLabel = $t('page.dashboard.analytics.successRequests');
  const failedLabel = $t('page.dashboard.analytics.failedRequests');

  return [
    ...newData.successData.map((value, index) => ({
      category: successLabel,
      hour: `${index}:00`,
      value,
    })),
    ...newData.failedData.map((value, index) => ({
      category: failedLabel,
      hour: `${index}:00`,
      value,
    })),
  ];
}

const summaryCards = computed<SummaryCard[]>(() => {
  const data = props.data;
  if (!data) return [];

  const hourlyTotals = createHourlyTotals(data);
  const successTotal = sumValues(data.successData);
  const failedTotal = sumValues(data.failedData);
  const total = successTotal + failedTotal;
  let peak = { failed: 0, hour: '0:00', success: 0, total: 0 };
  for (const item of hourlyTotals) {
    if (item.total > peak.total) {
      peak = item;
    }
  }

  return [
    {
      accent: dash.primary,
      helper: $t('page.dashboard.analytics.avgPerHour', {
        value: formatNumber(
          hourlyTotals.length === 0 ? 0 : total / hourlyTotals.length,
        ),
      }),
      label: $t('page.dashboard.analytics.todayRequests'),
      value: formatNumber(total),
    },
    {
      accent: dash.success,
      helper: $t('page.dashboard.analytics.successRequests'),
      label: $t('page.dashboard.analytics.successRate'),
      value: `${percentage(successTotal, total)}%`,
    },
    {
      accent: dash.danger,
      helper: `${formatNumber(failedTotal)} ${$t('page.dashboard.analytics.failedRequests')}`,
      label: $t('page.dashboard.analytics.failureRate'),
      value: `${percentage(failedTotal, total)}%`,
    },
    {
      accent: dash.secondary,
      helper: $t('page.dashboard.analytics.peakRequests', {
        value: formatNumber(peak.total),
      }),
      label: $t('page.dashboard.analytics.peakHour'),
      value: peak.hour,
    },
  ];
});

function getChartOptions(newData: DashboardApi.TrendsData): G2ChartOptions {
  const successLabel = $t('page.dashboard.analytics.successRequests');
  const failedLabel = $t('page.dashboard.analytics.failedRequests');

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
      color: 'category',
      x: 'hour',
      y: 'value',
    },
    interaction: [
      {
        crosshairs: true,
        css: {
          '.g2-tooltip': {
            background: 'hsl(var(--popover))',
            border: '1px solid hsl(var(--border))',
            color: 'hsl(var(--popover-foreground))',
            'box-shadow': '0 8px 24px rgb(0 0 0 / 0.16)',
          },
          '.g2-tooltip-list-item-name, .g2-tooltip-list-item-name-label, .g2-tooltip-list-item-value':
            {
              color: 'hsl(var(--popover-foreground))',
            },
          '.g2-tooltip-title': {
            color: 'hsl(var(--muted-foreground))',
          },
        },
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
        domain: [successLabel, failedLabel],
        range: [dash.success, dash.danger],
      },
      y: {
        nice: true,
      },
    },

    tooltip: {
      items: [
        {
          channel: 'y',
          valueFormatter: (value: number) => formatNumber(value),
        },
      ],
      title: 'hour',
    },
    type: 'line',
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
    <!--
      指标直接铺在 Card(SHELL) 底上，不嵌独立色底/描边小卡（彩色只留圆点）。
    -->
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
