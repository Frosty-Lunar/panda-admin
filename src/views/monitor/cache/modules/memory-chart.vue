<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

import { formatBytes } from '../../system/composables/use-monitor-data';

const props = defineProps<{
  memory: CacheMonitorApi.SnapshotMemory;
}>();

const chart = skinChartColors;

interface MemoryRow {
  label: string;
  value: number;
}

const chartRef = ref<HTMLElement>();
const containerRef = ref<HTMLElement>();
const { renderG2Chart } = useG2Chart(chartRef);
const isVisible = useElementVisibility(containerRef);

const rows = computed<MemoryRow[]>(() => {
  return [
    {
      label: $t('page.monitor.cache.memoryUsed'),
      value: props.memory.usedMemoryBytes ?? 0,
    },
    {
      label: $t('page.monitor.cache.memoryDataset'),
      value: props.memory.usedMemoryDatasetBytes ?? 0,
    },
    {
      label: $t('page.monitor.cache.memoryOverhead'),
      value: props.memory.usedMemoryOverheadBytes ?? 0,
    },
    {
      label: $t('page.monitor.cache.memoryRss'),
      value: props.memory.usedMemoryRssBytes ?? 0,
    },
    {
      label: $t('page.monitor.cache.memoryPeak'),
      value: props.memory.usedMemoryPeakBytes ?? 0,
    },
    ...(props.memory.maxMemoryUnlimited
      ? []
      : [
          {
            label: $t('page.monitor.cache.memoryMax'),
            value: props.memory.maxMemoryBytes ?? 0,
          },
        ]),
  ].filter((item) => item.value > 0);
});

const emptyDescription = computed(() => {
  if (!props.memory.available && props.memory.reason)
    return props.memory.reason;
  return $t('page.monitor.cache.memoryChartEmpty');
});

function getChartOptions(data: MemoryRow[]): G2ChartOptions {
  return {
    axis: {
      x: {
        labelAutoEllipsis: true,
        labelAutoHide: true,
        title: false,
      },
      y: {
        grid: true,
        labelFormatter: (value: number) => formatBytes(value),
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
        range: chart.palette,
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
          name: $t('page.monitor.cache.chartMemory'),
          valueFormatter: (value: number) => formatBytes(value),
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
