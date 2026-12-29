<script lang="ts" setup>
import type { ApiLogApi } from '#/api/monitor/api-log';

import { computed, onMounted, ref } from 'vue';

import { getApiLogStats } from '#/api/monitor/api-log';
import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

const chart = skinChartColors;

const loading = ref(true);
const stats = ref<ApiLogApi.Stats | null>(null);

async function fetchStats() {
  loading.value = true;
  try {
    stats.value = await getApiLogStats();
  } finally {
    loading.value = false;
  }
}

onMounted(fetchStats);

const total = computed(() => stats.value?.totalCount ?? 0);
const successCount = computed(() => stats.value?.successCount ?? 0);
const failCount = computed(() => stats.value?.failCount ?? 0);

const successPct = computed(() =>
  total.value === 0 ? 0 : (successCount.value / total.value) * 100,
);
const failPct = computed(() =>
  total.value === 0 ? 0 : (failCount.value / total.value) * 100,
);

function formatPct(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

const successPctText = computed(() =>
  total.value === 0 ? '—' : formatPct(successPct.value),
);
const failPctText = computed(() => formatPct(failPct.value));
const todayRate = computed(
  () => Math.round((stats.value?.todaySuccessRate ?? 0) * 1000) / 10,
);
const todayRateText = computed(() =>
  stats.value ? formatPct(todayRate.value) : '—',
);

// 分段宽度不足以放下文字时,计数移到构成条下方
const successInside = computed(
  () => successCount.value > 0 && successPct.value >= 15,
);
const failInside = computed(() => failCount.value > 0 && failPct.value >= 15);

const avgMs = computed(() => Math.round(stats.value?.avgDuration ?? 0));
const avgText = computed(() => {
  if (total.value === 0) return '—';
  return avgMs.value < 1000
    ? `${avgMs.value}`
    : `${(avgMs.value / 1000).toFixed(1)}`;
});

const durationGrade = computed(() => {
  if (total.value === 0) return null;
  if (avgMs.value < 1000) {
    return { color: chart.success, key: 'durationFast' };
  }
  if (avgMs.value < 3000) {
    return { color: chart.warning, key: 'durationNormal' };
  }
  return { color: chart.danger, key: 'durationSlow' };
});

function rateColor(rate: number): string {
  return chart.healthLevel(rate, 95, 80);
}
</script>

<template>
  <div class="mb-4 rounded-lg border border-border bg-card px-6 py-4">
    <!-- 加载骨架 -->
    <div v-if="loading" class="grid grid-cols-1 gap-y-5 sm:grid-cols-3">
      <div
        v-for="index in 3"
        :key="index"
        class="space-y-3 sm:px-6 sm:first:pl-0 sm:last:pr-0"
      >
        <div
          class="h-3.5 w-16 animate-pulse rounded bg-muted motion-reduce:animate-none"
        ></div>
        <div
          class="h-7 w-28 animate-pulse rounded bg-muted motion-reduce:animate-none"
        ></div>
      </div>
      <div
        class="h-[30px] animate-pulse rounded-md bg-muted motion-reduce:animate-none sm:col-span-3"
      ></div>
    </div>

    <template v-else>
      <div
        class="grid grid-cols-1 gap-y-5 sm:grid-cols-3 sm:divide-x sm:divide-border sm:gap-y-6"
      >
        <div class="sm:pr-6">
          <p class="text-[13px] leading-none text-muted-foreground">
            {{ $t('page.monitor.apiLog.statsTotalCount') }}
          </p>
          <p
            class="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground"
          >
            {{ total.toLocaleString() }}
          </p>
        </div>

        <div class="sm:px-6">
          <p class="text-[13px] leading-none text-muted-foreground">
            {{ $t('page.monitor.apiLog.statsAvgDuration') }}
          </p>
          <p
            class="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground"
          >
            {{ avgText
            }}<span
              v-if="total > 0"
              class="ml-0.5 text-[15px] font-medium text-muted-foreground"
              >{{ $t('page.monitor.apiLog.durationUnit') }}</span>
            <span
              v-if="durationGrade"
              class="ml-2.5 inline-block translate-y-[-3px] rounded px-2 py-0.5 font-sans text-xs font-medium"
              :style="{
                color: durationGrade.color,
                background: `color-mix(in srgb, ${durationGrade.color} 12%, transparent)`,
              }"
            >
              {{ $t(`page.monitor.apiLog.${durationGrade.key}`) }}
            </span>
          </p>
        </div>

        <div class="sm:pl-6">
          <p class="text-[13px] leading-none text-muted-foreground">
            {{ $t('page.monitor.apiLog.statsTodayCount') }}
          </p>
          <p
            class="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground"
          >
            {{ (stats?.todayCount ?? 0).toLocaleString() }}
          </p>
          <p class="mt-2 font-mono text-xs tabular-nums text-muted-foreground">
            {{ $t('page.monitor.apiLog.statsTodaySuccessRate') }}
            <span
              class="ml-1 font-semibold"
              :style="{ color: rateColor(todayRate) }"
              >{{ todayRateText }}%</span>
          </p>
        </div>
      </div>

      <!-- 成功/失败构成条:成功 + 失败 = 总数 -->
      <div
        v-if="total === 0"
        class="mt-4 flex h-[30px] items-center rounded-md bg-muted px-3 font-mono text-xs text-muted-foreground"
      >
        {{ $t('page.monitor.apiLog.noRecords') }}
      </div>
      <template v-else>
        <div
          class="mt-4 flex h-[30px] overflow-hidden rounded-md bg-muted font-mono text-xs tabular-nums"
        >
          <div
            v-if="successCount > 0"
            class="flex items-center overflow-hidden whitespace-nowrap px-3 font-medium text-white transition-[width] duration-500 motion-reduce:transition-none"
            :style="{ width: `${successPct}%`, background: chart.success }"
          >
            <span v-if="successInside">
              {{ $t('page.monitor.apiLog.statsSuccessCount') }}
              {{ successCount.toLocaleString() }} · {{ successPctText }}%
            </span>
          </div>
          <div
            v-if="failCount > 0"
            class="flex items-center justify-center overflow-hidden whitespace-nowrap px-1 font-medium text-white transition-[width] duration-500 motion-reduce:transition-none"
            :style="{ width: `${failPct}%`, background: chart.danger }"
          >
            <span v-if="failInside">
              {{ $t('page.monitor.apiLog.statsFailCount') }}
              {{ failCount.toLocaleString() }} · {{ failPctText }}%
            </span>
          </div>
        </div>

        <div
          v-if="!successInside || !failInside"
          class="mt-1.5 flex items-center justify-between font-mono text-xs tabular-nums text-muted-foreground"
        >
          <span v-if="!successInside && successCount > 0">
            {{ $t('page.monitor.apiLog.statsSuccessCount') }}
            {{ successCount.toLocaleString() }} · {{ successPctText }}%
          </span>
          <span v-if="failCount === 0">
            {{ $t('page.monitor.apiLog.noFailures') }}
          </span>
          <span
            v-else-if="!failInside"
            class="font-medium"
            :style="{ color: chart.danger }"
          >
            {{ $t('page.monitor.apiLog.statsFailCount') }}
            {{ failCount.toLocaleString() }} · {{ failPctText }}%
          </span>
        </div>
      </template>
    </template>
  </div>
</template>
