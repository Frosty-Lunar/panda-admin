<script lang="ts" setup>
import type { G2ChartOptions } from '@panda/plugins/antv-g2';

import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed, ref, watch } from 'vue';

import { useG2Chart } from '@panda/plugins/antv-g2';

import { useElementVisibility } from '@vueuse/core';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

const props = defineProps<{
  keyspace: CacheMonitorApi.SnapshotKeyspace;
}>();

const chart = skinChartColors;

interface KeyspaceRow {
  db: string;
  metric: string;
  value: number;
}

const chartRef = ref<HTMLElement>();
const containerRef = ref<HTMLElement>();
const { renderG2Chart } = useG2Chart(chartRef);
const isVisible = useElementVisibility(containerRef);

const keyLabel = $t('page.monitor.cache.keyspaceKeys');
const expiresLabel = $t('page.monitor.cache.keyspaceExpires');

const rows = computed<KeyspaceRow[]>(() =>
  props.keyspace.databases
    .flatMap((item) => [
      {
        db: item.database,
        metric: keyLabel,
        value: item.keys ?? 0,
      },
      {
        db: item.database,
        metric: expiresLabel,
        value: item.expires ?? 0,
      },
    ])
    .filter((item) => item.value > 0),
);

const emptyDescription = computed(() => {
  if (!props.keyspace.available && props.keyspace.reason) {
    return props.keyspace.reason;
  }
  return $t('page.monitor.cache.keyspaceChartEmpty');
});

function getChartOptions(data: KeyspaceRow[]): G2ChartOptions {
  return {
    axis: {
      x: {
        labelAutoHide: true,
        title: false,
      },
      y: {
        grid: true,
        labelFormatter: (value: number) => value.toLocaleString(),
        title: false,
      },
    },
    data,
    encode: {
      color: 'metric',
      x: 'db',
      y: 'value',
    },
    legend: {
      color: {
        position: 'bottom',
      },
    },
    scale: {
      color: {
        domain: [keyLabel, expiresLabel],
        range: chart.range('primary', 'warning'),
      },
    },
    style: {
      radiusTopLeft: 4,
      radiusTopRight: 4,
    },
    tooltip: {
      items: [
        {
          field: 'value',
          name: $t('page.monitor.cache.chartKeyCount'),
          valueFormatter: (value: number) => value.toLocaleString(),
        },
      ],
      title: 'db',
    },
    transform: [{ type: 'dodgeX' }],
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
