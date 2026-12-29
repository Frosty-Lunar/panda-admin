<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

const props = defineProps<{
  events: CacheMonitorApi.SnapshotEvents;
  throughput: CacheMonitorApi.SnapshotThroughput;
}>();

const chart = skinChartColors;

interface PerformanceRow {
  label: string;
  value: number;
}

const chartRef = ref<HTMLElement>();
const containerRef = ref<HTMLElement>();
const { renderG2Chart } = useG2Chart(chartRef);
const isVisible = useElementVisibility(containerRef);

const rows = computed<PerformanceRow[]>(() => {
  return [
    {
      label: $t('page.monitor.cache.performanceHits'),
      value: props.throughput.keyspaceHitsTotal ?? 0,
    },
    {
      label: $t('page.monitor.cache.performanceMisses'),
      value: props.throughput.keyspaceMissesTotal ?? 0,
    },
    {
      label: $t('page.monitor.cache.performanceExpired'),
      value: props.events.expiredKeysTotal ?? 0,
    },
    {
      label: $t('page.monitor.cache.performanceEvicted'),
      value: props.events.evictedKeysTotal ?? 0,
    },
  ].filter((item) => item.value > 0);
});

const emptyDescription = computed(() => {
  if (!props.throughput.available && props.throughput.reason) {
    return props.throughput.reason;
  }
  if (!props.events.available && props.events.reason) {
    return props.events.reason;
  }
  return $t('page.monitor.cache.performanceChartEmpty');
});

function getChartOptions(data: PerformanceRow[]): G2ChartOptions {
  return {
    axis: {
      x: {
        labelAutoEllipsis: true,
        labelAutoHide: true,
        title: false,
      },
      y: {
        grid: true,
        labelFormatter: (value: number) => value.toLocaleString(),
        title: false,
      },
    },
    coordinate: {
      transform: [{ type: 'transpose' }],
    },
    data,
    encode: {
      color: 'label',
      x: 'label',
      y: 'value',
    },
    legend: false,
    scale: {
      color: {
        range: chart.range('success', 'warning', 'primary', 'danger'),
      },
    },
    style: {
      radiusBottomRight: 5,
      radiusTopRight: 5,
    },
    tooltip: {
      items: [
        {
          field: 'value',
          name: $t('page.monitor.cache.chartValue'),
          valueFormatter: (value: number) => value.toLocaleString(),
        },
      ],
      title: 'label',
    },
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
      class="flex h-full items-center justify-center px-4 text-center text-sm text-muted-foreground"
    >
      {{ emptyDescription }}
    </div>
    <div v-show="rows.length > 0" ref="chartRef" class="h-full w-full"></div>
  </div>
</template>
