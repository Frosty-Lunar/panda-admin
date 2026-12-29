<script lang="ts" setup>
import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';

import { RefreshCw } from '@panda-core/icons';
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from '@panda-core/shadcn-ui';

import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

import {
  formatMetricCount,
  formatMetricMillis,
} from '../composables/use-monitor-data';

const props = defineProps<{
  autoRefresh: boolean;
  bootTime?: string;
  collectedAt?: string;
  httpAvgDuration: number;
  httpErrors: number;
  httpMaxDuration: number;
  httpRequests: number;
  loading: boolean;
  metaLine?: string;
  refreshInterval: number;
  uptimeLabel?: string;
}>();

const emit = defineEmits<{
  refresh: [];
  'update:autoRefresh': [value: boolean];
  'update:refreshInterval': [value: number];
}>();

const chart = skinChartColors;

const intervalOptions = [
  { label: '3s', value: 3000 },
  { label: '5s', value: 5000 },
  { label: '10s', value: 10_000 },
  { label: '30s', value: 30_000 },
];

/** Select 的 item 值只能是字符串，对外仍以毫秒数字抛出 */
const intervalValue = computed(() => String(props.refreshInterval));

function onAutoRefreshChange(value: unknown) {
  emit('update:autoRefresh', value === true);
}

function onIntervalChange(value: unknown) {
  if (typeof value !== 'number' && typeof value !== 'string') return;
  const interval = Number(value);
  if (!Number.isFinite(interval)) return;
  emit('update:refreshInterval', interval);
}

const counters = computed(() => [
  {
    label: $t('page.monitor.system.httpRequests'),
    value: formatMetricCount(props.httpRequests),
  },
  {
    label: $t('page.monitor.system.httpErrors'),
    value: formatMetricCount(props.httpErrors),
  },
  {
    label: $t('page.monitor.system.httpAvgDuration'),
    value: formatMetricMillis(props.httpAvgDuration),
  },
  {
    label: $t('page.monitor.system.httpMaxDuration'),
    value: formatMetricMillis(props.httpMaxDuration),
  },
]);
</script>

<template>
  <div class="health-hero rounded-xl border border-border bg-card">
    <div class="flex flex-wrap items-start justify-between gap-4 p-4">
      <div class="flex min-w-0 items-start gap-3">
        <span
          class="inline-flex h-11 w-11 flex-none items-center justify-center rounded-xl"
          :style="{ background: `${chart.success}14`, color: chart.success }"
        >
          <IconifyIcon icon="lucide:check" class="text-xl" />
        </span>
        <div class="min-w-0">
          <div class="flex items-center gap-2">
            <h2 class="text-lg font-semibold tracking-tight text-foreground">
              {{ $t('page.monitor.system.healthNormal') }}
            </h2>
            <span
              class="status-dot"
              :style="{ background: chart.success }"
              aria-hidden="true"
            ></span>
          </div>
          <p class="mt-1 truncate text-xs text-muted-foreground">
            {{ metaLine || '-' }}
          </p>
          <p class="mt-0.5 text-xs text-muted-foreground tabular-nums">
            <span v-if="bootTime">
              {{ $t('page.monitor.system.bootTime') }} {{ bootTime }}
            </span>
            <span v-if="uptimeLabel"> · {{ uptimeLabel }}</span>
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
        <label class="flex items-center gap-1.5 text-xs text-muted-foreground">
          {{ $t('page.monitor.system.autoRefresh') }}
          <Switch
            class="scale-90"
            :model-value="autoRefresh"
            @update:model-value="onAutoRefreshChange"
          />
        </label>
        <Select
          :model-value="intervalValue"
          @update:model-value="onIntervalChange"
        >
          <SelectTrigger
            class="w-21 px-2 text-xs"
            :aria-label="$t('page.monitor.system.refreshInterval')"
            size="sm"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="option in intervalOptions"
              :key="option.value"
              :value="String(option.value)"
            >
              {{ option.label }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Button
          :disabled="loading"
          size="sm"
          type="button"
          variant="outline"
          @click="emit('refresh')"
        >
          <RefreshCw :class="loading && 'animate-spin'" />
          {{ $t('page.monitor.system.refresh') }}
        </Button>
        <span
          v-if="collectedAt"
          class="text-xs text-muted-foreground tabular-nums"
        >
          {{ $t('page.monitor.system.lastUpdatedAt') }} {{ collectedAt }}
        </span>
      </div>
    </div>

    <dl
      class="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border px-4 py-3"
    >
      <span
        class="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground"
      >
        {{ $t('page.monitor.system.sinceLaunch') }}
      </span>
      <div v-for="counter in counters" :key="counter.label" class="min-w-24">
        <dt class="text-[11px] text-muted-foreground">{{ counter.label }}</dt>
        <dd
          class="text-sm font-semibold tabular-nums tracking-tight text-foreground"
        >
          {{ counter.value }}
        </dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.status-dot {
  position: relative;
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 9999px;
}

.status-dot::before {
  position: absolute;
  inset: -4px;
  content: '';
  background: inherit;
  border-radius: 9999px;
  opacity: 0.25;
  animation: status-breathe 2.6s ease-in-out infinite;
}

@keyframes status-breathe {
  0%,
  100% {
    opacity: 0.2;
    transform: scale(0.72);
  }

  50% {
    opacity: 0.42;
    transform: scale(1.12);
  }
}

@media (prefers-reduced-motion: reduce) {
  .status-dot::before {
    animation: none;
  }
}
</style>
