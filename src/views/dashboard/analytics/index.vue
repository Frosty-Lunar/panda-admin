<script lang="ts" setup>
import type { CSSProperties } from 'vue';

import type { DashboardApi } from '#/api/dashboard';

import { computed, defineAsyncComponent, onMounted, ref } from 'vue';

import { IconifyIcon } from '@panda/icons';

import { getAnalysisData } from '#/api/dashboard';
import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

/**
 * 图表组件全部异步化：首屏只加载页面壳与概览指标，
 * G2 图表代码拆到独立 chunk 并行拉取，避免页面 chunk 被图表库拖大。
 */
const AnalyticsBrowserDistribution = defineAsyncComponent(
  () => import('./analytics-browser-distribution.vue'),
);
const AnalyticsLoginPlatformDistribution = defineAsyncComponent(
  () => import('./analytics-login-platform-distribution.vue'),
);
const AnalyticsRequestMethodDistribution = defineAsyncComponent(
  () => import('./analytics-request-method-distribution.vue'),
);
const AnalyticsTrends = defineAsyncComponent(
  () => import('./analytics-trends.vue'),
);
const AnalyticsVisits = defineAsyncComponent(
  () => import('./analytics-visits.vue'),
);

const metricColors = skinChartColors.metrics;

/** 指标色安全取值：noUncheckedIndexedAccess 下数组索引可能为 undefined */
const metricAccent = (index: number) =>
  metricColors[index] ?? 'hsl(var(--primary))';

type TrendTab = 'trends' | 'visits';

interface OverviewStat {
  accent: string;
  /** 失败段占比：仅接口健康指标使用，与 fill 拼成一条分段条 */
  failedShare?: number;
  /** 主进度占比（今日增量占总量 / 成功率 / 异常占比） */
  fill: number;
  helper: string;
  icon: string;
  label: string;
  value: string;
}

function sumValues(values?: number[]) {
  return values?.reduce((total, value) => total + value, 0) ?? 0;
}

function percentage(value: number, total: number) {
  if (total === 0) return 0;
  return Math.round((value / total) * 1000) / 10;
}

function formatNumber(value?: number) {
  return Math.round(value ?? 0).toLocaleString();
}

const analysis = ref<DashboardApi.AnalysisData>();
const loading = ref(true);
const refreshedAt = ref('');

const successRequests = computed(() =>
  sumValues(analysis.value?.trends.successData),
);
const failedRequests = computed(() =>
  sumValues(analysis.value?.trends.failedData),
);
const todayRequests = computed(
  () => successRequests.value + failedRequests.value,
);

/** 今日概览：四项今日增量（附占总量进度）+ 接口健康两项（成功/异常分段条） */
const overviewStats = computed((): OverviewStat[] => {
  const data = analysis.value;
  const dash = '—';
  const totalLabel = $t('page.dashboard.analytics.totalSummary');
  const total = (value?: number) =>
    value === undefined ? dash : `${totalLabel} ${formatNumber(value)}`;
  const share = (today?: number, all?: number) =>
    today === undefined || !all ? 0 : Math.min(100, percentage(today, all));

  const successRate = percentage(successRequests.value, todayRequests.value);
  const failureRate = percentage(failedRequests.value, todayRequests.value);

  return [
    {
      accent: metricAccent(0),
      fill: share(data?.overview.user.value, data?.overview.user.totalValue),
      helper: total(data?.overview.user.totalValue),
      icon: 'lucide:users',
      label: $t('page.dashboard.analytics.userCount'),
      value: data ? formatNumber(data.overview.user.value) : dash,
    },
    {
      accent: metricAccent(1),
      fill: share(
        data?.overview.visits.value,
        data?.overview.visits.totalValue,
      ),
      helper: total(data?.overview.visits.totalValue),
      icon: 'lucide:eye',
      label: $t('page.dashboard.analytics.visitCount'),
      value: data ? formatNumber(data.overview.visits.value) : dash,
    },
    {
      accent: metricAccent(2),
      fill: share(
        data?.overview.logins.value,
        data?.overview.logins.totalValue,
      ),
      helper: total(data?.overview.logins.totalValue),
      icon: 'lucide:log-in',
      label: $t('page.dashboard.analytics.loginCount'),
      value: data ? formatNumber(data.overview.logins.value) : dash,
    },
    {
      accent: metricAccent(3),
      fill: share(
        data?.overview.announcements.value,
        data?.overview.announcements.totalValue,
      ),
      helper: total(data?.overview.announcements.totalValue),
      icon: 'lucide:megaphone',
      label: $t('page.dashboard.analytics.announcementCount'),
      value: data ? formatNumber(data.overview.announcements.value) : dash,
    },
    {
      accent: metricAccent(4),
      failedShare: data ? Math.max(0, 100 - successRate) : 0,
      fill: data ? successRate : 0,
      helper: `${$t('page.dashboard.analytics.todayRequests')} ${formatNumber(todayRequests.value)}`,
      icon: 'lucide:shield-check',
      label: $t('page.dashboard.analytics.successRate'),
      value: data ? `${successRate}%` : dash,
    },
    {
      accent: metricAccent(5),
      fill: data ? failureRate : 0,
      helper: `${$t('page.dashboard.analytics.failedRequests')} ${formatNumber(failedRequests.value)}`,
      icon: 'lucide:triangle-alert',
      label: $t('page.dashboard.analytics.failureRate'),
      value: data ? `${failureRate}%` : dash,
    },
  ];
});

/** 今日请求峰值时段：按小时成功+异常求和取最大，全天无请求时为 null */
const peakHour = computed(() => {
  const success = analysis.value?.trends.successData ?? [];
  const failed = analysis.value?.trends.failedData ?? [];
  let peak = -1;
  let peakValue = 0;
  for (let hour = 0; hour < 24; hour += 1) {
    const value = (success[hour] ?? 0) + (failed[hour] ?? 0);
    if (value > peakValue) {
      peak = hour;
      peakValue = value;
    }
  }
  if (peak < 0) return null;
  return {
    label: `${String(peak).padStart(2, '0')}:00`,
    value: peakValue,
  };
});

/** 24 小时请求脉冲：柱高为相对峰值，柱底红色段为异常请求占比 */
const hourlyPulse = computed(() => {
  const success = analysis.value?.trends.successData ?? [];
  const failed = analysis.value?.trends.failedData ?? [];
  const hours = Array.from({ length: 24 }, (_, hour) => {
    const ok = success[hour] ?? 0;
    const bad = failed[hour] ?? 0;
    return { hour, total: ok + bad, bad };
  });
  const max = Math.max(1, ...hours.map((item) => item.total));
  return hours.map((item) => ({
    failedShare: item.total === 0 ? 0 : (item.bad / item.total) * 100,
    height: item.total === 0 ? 4 : Math.max(8, (item.total / max) * 100),
    label: `${String(item.hour).padStart(2, '0')}:00 · ${formatNumber(item.total)}`,
  }));
});

function accentStyle(accent: string) {
  return { '--an-accent': accent } as CSSProperties;
}

const activeTrendTab = ref<TrendTab>('trends');

const trendTabs = computed<Array<{ label: string; value: TrendTab }>>(() => [
  {
    label: $t('page.dashboard.analytics.trafficTrend'),
    value: 'trends',
  },
  {
    label: $t('page.dashboard.analytics.monthlyVisits'),
    value: 'visits',
  },
]);

async function loadAnalysisData() {
  loading.value = true;
  try {
    const data = await getAnalysisData();
    analysis.value = data ?? undefined;
    refreshedAt.value = new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());
  } catch (error) {
    console.error($t('page.dashboard.analytics.loadError'), error);
  } finally {
    loading.value = false;
  }
}

onMounted(loadAnalysisData);
</script>

<template>
  <div class="space-y-3 p-3 md:p-4" data-dashboard="analytics">
    <!-- 今日概览：四项今日增量 + 接口健康，指标格内带占比条与 24 小时脉冲 -->
    <section class="an-overview">
      <header class="an-overview__head">
        <div class="flex min-w-0 items-center gap-1.5">
          <IconifyIcon
            class="size-3.5 shrink-0 text-muted-foreground/60"
            icon="lucide:gauge"
          />
          <h2
            class="truncate text-[11px] font-semibold tracking-[0.06em] text-muted-foreground"
          >
            {{ $t('page.dashboard.analytics.overviewTitle') }}
          </h2>
          <span v-if="peakHour" class="an-peak">
            {{
              $t('page.dashboard.analytics.peakRequests', {
                value: `${peakHour.label} · ${formatNumber(peakHour.value)}`,
              })
            }}
          </span>
        </div>
        <div class="an-overview__meta">
          <div v-if="analysis" class="an-pulse" aria-hidden="true">
            <span
              v-for="(bar, index) in hourlyPulse"
              :key="index"
              class="an-pulse__bar"
              :style="{ height: `${bar.height}%` }"
              :title="bar.label"
            >
              <span
                v-if="bar.failedShare > 0"
                class="an-pulse__failed"
                :style="{ height: `${bar.failedShare}%` }"
              ></span>
            </span>
          </div>
          <span
            class="shrink-0 text-[11px] tabular-nums text-muted-foreground/60"
          >
            {{
              refreshedAt
                ? $t('page.dashboard.analytics.refreshedAt', {
                    time: refreshedAt,
                  })
                : ''
            }}
          </span>
        </div>
      </header>
      <div class="an-overview__grid">
        <template v-if="loading && !analysis">
          <div
            v-for="index in 6"
            :key="index"
            class="an-tile an-tile--skeleton animate-pulse"
          ></div>
        </template>
        <template v-else>
          <article
            v-for="stat in overviewStats"
            :key="stat.label"
            class="an-tile"
            :style="accentStyle(stat.accent)"
          >
            <div class="an-tile__head">
              <span class="an-tile__icon">
                <IconifyIcon class="size-3.5" :icon="stat.icon" />
              </span>
              <span class="an-tile__label">{{ stat.label }}</span>
            </div>
            <p class="an-tile__value">{{ stat.value }}</p>
            <p class="an-tile__helper">{{ stat.helper }}</p>
            <div class="an-tile__track">
              <span
                class="an-tile__fill"
                :style="{ width: `${stat.fill}%` }"
              ></span>
              <span
                v-if="stat.failedShare"
                class="an-tile__fail"
                :style="{ width: `${stat.failedShare}%` }"
              ></span>
            </div>
          </article>
        </template>
      </div>
    </section>

    <!-- 访问趋势：tab 切换 + 手动刷新 -->
    <section class="overflow-hidden rounded-lg border border-border/70 bg-card">
      <header
        class="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-3 pb-1 pt-2.5"
      >
        <div class="flex min-w-0 items-center gap-1.5">
          <IconifyIcon
            class="size-3.5 shrink-0 text-muted-foreground/60"
            icon="lucide:activity"
          />
          <h2
            class="truncate text-[11px] font-semibold tracking-[0.06em] text-muted-foreground"
          >
            {{ $t('page.dashboard.analytics.visitTrend') }}
          </h2>
        </div>
        <div class="an-tabs" role="tablist">
          <button
            v-for="tab in trendTabs"
            :key="tab.value"
            class="an-tab"
            :class="{ 'an-tab--active': activeTrendTab === tab.value }"
            role="tab"
            type="button"
            :aria-selected="activeTrendTab === tab.value"
            @click="activeTrendTab = tab.value"
          >
            {{ tab.label }}
          </button>
        </div>
        <button
          class="an-refresh"
          :disabled="loading"
          type="button"
          :title="$t('page.dashboard.analytics.refresh')"
          @click="loadAnalysisData"
        >
          <IconifyIcon
            class="size-3.5"
            :class="{ 'an-spin': loading }"
            icon="lucide:refresh-cw"
          />
          <span class="hidden sm:inline">{{
            $t('page.dashboard.analytics.refresh')
          }}</span>
        </button>
      </header>
      <div class="px-2 pb-2 pt-1">
        <div
          v-if="loading && !analysis"
          class="h-[396px] animate-pulse rounded-md bg-muted/40"
        ></div>
        <AnalyticsTrends
          v-else-if="activeTrendTab === 'trends'"
          :data="analysis?.trends"
        />
        <AnalyticsVisits v-else :data="analysis?.monthlyVisits" />
      </div>
    </section>

    <!-- 分布面板：浏览器 / 请求方法 / 登录系统 -->
    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
      <section
        class="overflow-hidden rounded-lg border border-border/70 bg-card"
      >
        <header class="flex items-center gap-1.5 px-3 pb-0.5 pt-2.5">
          <IconifyIcon
            class="size-3.5 shrink-0 text-muted-foreground/60"
            icon="lucide:compass"
          />
          <h2
            class="truncate text-[11px] font-semibold tracking-[0.06em] text-muted-foreground"
          >
            {{ $t('page.dashboard.analytics.browserVisits') }}
          </h2>
        </header>
        <div class="px-3 pb-3 pt-1">
          <div
            v-if="loading && !analysis"
            class="h-[340px] animate-pulse rounded-md bg-muted/40"
          ></div>
          <AnalyticsBrowserDistribution
            v-else
            :data="analysis?.browserDistribution"
          />
        </div>
      </section>

      <section
        class="overflow-hidden rounded-lg border border-border/70 bg-card"
      >
        <header class="flex items-center gap-1.5 px-3 pb-0.5 pt-2.5">
          <IconifyIcon
            class="size-3.5 shrink-0 text-muted-foreground/60"
            icon="lucide:git-branch"
          />
          <h2
            class="truncate text-[11px] font-semibold tracking-[0.06em] text-muted-foreground"
          >
            {{ $t('page.dashboard.analytics.requestMethodRatio') }}
          </h2>
        </header>
        <div class="px-3 pb-3 pt-1">
          <div
            v-if="loading && !analysis"
            class="h-[340px] animate-pulse rounded-md bg-muted/40"
          ></div>
          <AnalyticsRequestMethodDistribution
            v-else
            :data="analysis?.requestMethodDistribution"
          />
        </div>
      </section>

      <section
        class="overflow-hidden rounded-lg border border-border/70 bg-card"
      >
        <header class="flex items-center gap-1.5 px-3 pb-0.5 pt-2.5">
          <IconifyIcon
            class="size-3.5 shrink-0 text-muted-foreground/60"
            icon="lucide:monitor-smartphone"
          />
          <h2
            class="truncate text-[11px] font-semibold tracking-[0.06em] text-muted-foreground"
          >
            {{ $t('page.dashboard.analytics.loginSystemDistribution') }}
          </h2>
        </header>
        <div class="px-3 pb-3 pt-1">
          <div
            v-if="loading && !analysis"
            class="h-[340px] animate-pulse rounded-md bg-muted/40"
          ></div>
          <AnalyticsLoginPlatformDistribution
            v-else
            :data="analysis?.loginPlatformDistribution"
          />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* ── 今日概览：指标格 + 24h 请求脉冲 ── */
.an-overview {
  overflow: hidden;
  background: hsl(var(--card));
  border: 1px solid hsl(var(--border) / 70%);
  border-radius: 0.5rem;
}

.an-overview__head {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  padding: 0.625rem 0.75rem 0;
}

.an-overview__meta {
  display: flex;
  gap: 0.625rem;
  align-items: center;
  margin-left: auto;
}

.an-peak {
  display: none;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--muted-foreground) / 80%);
  white-space: nowrap;
}

.an-pulse {
  display: flex;
  gap: 2px;
  align-items: flex-end;
  height: 1.25rem;
}

.an-pulse__bar {
  position: relative;
  width: 3px;
  min-height: 2px;
  overflow: hidden;
  background: hsl(var(--primary) / 35%);
  border-radius: 999px;
  transition:
    height 0.35s ease,
    background-color 0.15s ease;
}

.an-pulse__bar:hover {
  background: hsl(var(--primary) / 60%);
}

.an-pulse__failed {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  background: hsl(var(--destructive) / 75%);
}

.an-overview__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.5rem;
  padding: 0.5rem 0.75rem 0.75rem;
}

.an-tile {
  min-width: 0;
  padding: 0.5rem 0.5625rem 0.4375rem;
  background: hsl(var(--muted) / 18%);
  border: 1px solid hsl(var(--border) / 55%);
  border-radius: 0.375rem;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.an-tile:hover {
  background: hsl(var(--muted) / 28%);
  border-color: hsl(var(--border));
}

.an-tile--skeleton {
  height: 5.25rem;
  background: hsl(var(--muted) / 35%);
}

.an-tile__head {
  display: flex;
  gap: 0.375rem;
  align-items: center;
  font-size: 11px;
  color: hsl(var(--muted-foreground));
}

.an-tile__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1.125rem;
  height: 1.125rem;
  color: var(--an-accent);
  background: color-mix(in srgb, var(--an-accent) 14%, transparent);
  border-radius: 0.25rem;
}

.an-tile__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.an-tile__value {
  margin-top: 0.25rem;
  font-size: 1.25rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  color: hsl(var(--foreground));
  letter-spacing: -0.01em;
}

.an-tile__helper {
  margin-top: 0.0625rem;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 11px;
  line-height: 1.4;
  color: hsl(var(--muted-foreground) / 70%);
  white-space: nowrap;
}

.an-tile__track {
  display: flex;
  height: 3px;
  margin-top: 0.375rem;
  overflow: hidden;
  background: hsl(var(--border) / 60%);
  border-radius: 999px;
}

.an-tile__fill {
  height: 100%;
  background: var(--an-accent);
  border-radius: 999px;
  transition: width 0.45s ease;
}

.an-tile__fail {
  height: 100%;
  background: hsl(var(--destructive) / 75%);
}

@media (width >= 640px) {
  .an-overview__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (width >= 768px) {
  .an-peak {
    display: inline;
  }
}

@media (width >= 1280px) {
  .an-overview__grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .an-pulse__bar,
  .an-tile__fill {
    transition: none;
  }
}

/* ── 趋势 tab pills：与通知中心同一语汇 ── */
.an-tabs {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  background: hsl(var(--muted) / 45%);
  border: 1px solid hsl(var(--border) / 60%);
  border-radius: 999px;
}

.an-tab {
  display: inline-flex;
  align-items: center;
  height: 1.375rem;
  padding: 0 0.5625rem;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 999px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.an-tab--active {
  font-weight: 500;
  color: hsl(var(--primary));
  background: hsl(var(--card));
  box-shadow: 0 1px 2px hsl(215deg 30% 15% / 8%);
}

.an-tab:focus-visible,
.an-refresh:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
  outline-offset: 1px;
}

/* ── 刷新：头部右侧轻量动作 ── */
.an-refresh {
  display: inline-flex;
  gap: 0.3125rem;
  align-items: center;
  height: 1.375rem;
  padding: 0 0.5625rem;
  margin-left: auto;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: 1px solid hsl(var(--border) / 60%);
  border-radius: 999px;
  transition:
    color 0.15s ease,
    border-color 0.15s ease;
}

.an-refresh:not(:disabled):hover {
  color: hsl(var(--primary));
  border-color: hsl(var(--primary) / 40%);
}

.an-refresh:disabled {
  cursor: default;
  opacity: 0.6;
}

.an-spin {
  animation: an-rotate 0.9s linear infinite;
}

@keyframes an-rotate {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .an-spin {
    animation: none;
  }

  .an-tab,
  .an-refresh {
    transition: none;
  }
}
</style>
