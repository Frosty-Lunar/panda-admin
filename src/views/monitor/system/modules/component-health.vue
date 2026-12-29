<script lang="ts">
export interface HealthIndicatorItem {
  detail: string;
  icon: string;
  label: string;
  status: 'danger' | 'ok' | 'warn';
  statusText: string;
}

export interface HealthGroupData {
  items: HealthIndicatorItem[];
  summary: string;
  summaryStatus: 'danger' | 'ok' | 'warn';
  title: string;
}
</script>

<script lang="ts" setup>
import { IconifyIcon } from '@panda/icons';

import { skinChartColors } from '#/utils/skin-chart-colors';

defineProps<{
  groups: HealthGroupData[];
}>();

const chart = skinChartColors;

function pillColor(status: HealthIndicatorItem['status']) {
  if (status === 'danger') return chart.danger;
  if (status === 'warn') return chart.warning;
  return chart.success;
}

function pillStyle(status: HealthIndicatorItem['status']) {
  const color = pillColor(status);
  return { background: `${color}16`, color };
}
</script>

<template>
  <div class="rounded-xl border border-border bg-card">
    <div
      v-for="(group, index) in groups"
      :key="group.title"
      class="p-4"
      :class="{ 'border-t border-border': index > 0 }"
    >
      <div class="flex items-center justify-between gap-3">
        <h3 class="text-sm font-semibold text-foreground">{{ group.title }}</h3>
        <span
          class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums"
          :style="pillStyle(group.summaryStatus)"
        >
          <span
            class="h-1 w-1 flex-none rounded-full"
            :style="{ background: pillColor(group.summaryStatus) }"
          ></span>
          {{ group.summary }}
        </span>
      </div>

      <div class="mt-3 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        <div
          v-for="item in group.items"
          :key="item.label"
          class="flex min-w-0 items-center gap-3 rounded-lg border border-border/70 px-3 py-2"
        >
          <span
            class="inline-flex h-8 w-8 flex-none items-center justify-center rounded-full border border-border text-muted-foreground"
          >
            <IconifyIcon :icon="item.icon" class="text-base" />
          </span>
          <div class="min-w-0 flex-1">
            <div class="truncate text-sm font-medium text-foreground">
              {{ item.label }}
            </div>
            <div
              class="truncate text-[11px] text-muted-foreground tabular-nums"
            >
              {{ item.detail }}
            </div>
          </div>
          <span
            class="flex-none rounded-full px-1.5 py-0.5 text-[11px] font-medium"
            :style="pillStyle(item.status)"
          >
            {{ item.statusText }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
