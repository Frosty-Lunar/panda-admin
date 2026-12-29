<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

const props = defineProps<{
  stats: CacheMonitorApi.Stats;
}>();

const chart = skinChartColors;

interface BusinessCacheRow {
  count: number;
  label: string;
}

const chartRef = ref<HTMLElement>();
const containerRef = ref<HTMLElement>();
const { renderG2Chart } = useG2Chart(chartRef);
const isVisible = useElementVisibility(containerRef);

const rows = computed<BusinessCacheRow[]>(() =>
  (props.stats.businessStats ?? [])
    .map((item) => ({
      count: item.count ?? 0,
      label: $t(item.labelKey),
    }))
    .filter((item) => item.count > 0),
);

function getChartOptions(data: BusinessCacheRow[]): G2ChartOptions {
  return {
    coordinate: {
      innerRadius: 0.62,
      type: 'theta',
    },
    data,
    encode: {
      color: 'label',
      y: 'count',
    },
    legend: {
      color: {
        position: 'bottom',
      },
    },
    scale: {
      color: {
        range: chart.palette,
      },
    },
    tooltip: {
      items: [
        {
          field: 'count',
          name: $t('page.monitor.cache.chartKeyCount'),
          valueFormatter: (value: number) => value.toLocaleString(),
        },
      ],
      title: 'label',
    },
    transform: [{ type: 'stackY' }],
    type: 'interval',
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
  <div ref="containerRef" class="h-[280px] w-full">
    <div
      v-if="rows.length === 0"
      class="flex h-full items-center justify-center text-sm text-muted-foreground"
    >
      {{ $t('page.monitor.cache.businessChartEmpty') }}
    </div>
    <div v-show="rows.length > 0" ref="chartRef" class="h-full w-full"></div>
  </div>
</template>
