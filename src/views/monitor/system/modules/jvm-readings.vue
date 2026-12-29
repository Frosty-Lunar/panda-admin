<script lang="ts" setup>
import type { SystemMonitorApi } from '#/api/monitor/system';

import { computed } from 'vue';

import { $t } from '#/locales';

import {
  formatBytes,
  formatMetricCount,
  formatUptime,
} from '../composables/use-monitor-data';

const props = defineProps<{
  application?: SystemMonitorApi.ApplicationMetrics;
  runtime?: SystemMonitorApi.Runtime;
}>();

interface ReadingItem {
  label: string;
  value: string;
}

const items = computed<ReadingItem[]>(() => {
  const app = props.application;
  const runtime = props.runtime;
  const list: ReadingItem[] = [
    {
      label: $t('page.monitor.system.jvmHeapMemory'),
      value: `${formatBytes(app?.jvmHeapUsedBytes)} / ${formatBytes(app?.jvmHeapMaxBytes)}`,
    },
    {
      label: $t('page.monitor.system.jvmNonHeapMemory'),
      value: `${formatBytes(app?.jvmNonHeapUsedBytes)} / ${formatBytes(app?.jvmNonHeapMaxBytes)}`,
    },
    {
      label: $t('page.monitor.system.jvmLiveThreads'),
      value: formatMetricCount(app?.jvmThreadLiveCount),
    },
    {
      label: $t('page.monitor.system.jvmDaemonThreads'),
      value: formatMetricCount(app?.jvmThreadDaemonCount),
    },
    {
      label: $t('page.monitor.system.processUptime'),
      value: formatUptime(app?.processUptimeMillis),
    },
    {
      label: $t('page.monitor.system.jvmVersion'),
      value: runtime?.jvmVersion ?? '-',
    },
  ];
  if (runtime?.jvmVendor) {
    list.push({
      label: $t('page.monitor.system.jvmVendor'),
      value: runtime.jvmVendor,
    });
  }
  if (runtime?.jvmName) {
    list.push({
      label: $t('page.monitor.system.jvmName'),
      value: runtime.jvmName,
    });
  }
  return list;
});
</script>

<template>
  <div class="rounded-xl border border-border bg-card p-4">
    <h3 class="text-sm font-semibold text-foreground">
      {{ $t('page.monitor.system.jvmSummaryTitle') }}
    </h3>
    <dl class="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
      <div v-for="item in items" :key="item.label" class="min-w-0">
        <dt class="text-[11px] text-muted-foreground">{{ item.label }}</dt>
        <dd
          class="mt-0.5 truncate text-xs font-medium tabular-nums text-foreground"
          :title="item.value"
        >
          {{ item.value }}
        </dd>
      </div>
    </dl>
  </div>
</template>
