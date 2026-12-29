<script lang="ts" setup>
import type { SystemMonitorApi } from '#/api/monitor/system';

import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { PandaAvatar } from '@panda/common-ui';
import { preferences } from '@panda/preferences';
import { useUserStore } from '@panda/stores';

import { $t } from '#/locales';
import { useNotificationStore } from '#/store';

/**
 * 值班台仪表带：身份 / 运行读数 / 班次时钟三段式。
 * 读数为仪表语义（等宽数字 + 阈值色），只在系统状态处出现，不铺到全页。
 */
interface Props {
  /** 页面级聚合数据加载中 */
  loading?: boolean;
  /** 后端聚合的系统摘要 */
  summary?: SystemMonitorApi.Summary;
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  summary: undefined,
});

type Tone = 'danger' | 'muted' | 'ok' | 'warn';

interface RailCell {
  label: string;
  percent?: number;
  tone: Tone;
  value: string;
}

const router = useRouter();
const userStore = useUserStore();
const notificationStore = useNotificationStore();

const unreadCount = computed(() => notificationStore.unreadCount);

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 6) return $t('page.dashboard.workspace.greetingBeforeDawn');
  if (hour < 9) return $t('page.dashboard.workspace.greetingMorning');
  if (hour < 12) return $t('page.dashboard.workspace.greetingForenoon');
  if (hour < 14) return $t('page.dashboard.workspace.greetingNoon');
  if (hour < 18) return $t('page.dashboard.workspace.greetingAfternoon');
  return $t('page.dashboard.workspace.greetingEvening');
});

const realName = computed(
  () =>
    userStore.userInfo?.realName || $t('page.dashboard.workspace.defaultUser'),
);

const dateText = computed(() =>
  new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  }).format(new Date()),
);

/* ── 班次时钟：值班台的唯一持续动效，每秒走字 ── */
const clockFormatter = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});
const now = ref(new Date());
const clockText = computed(() => clockFormatter.format(now.value));

let clockTimer: ReturnType<typeof setInterval> | undefined;
onMounted(() => {
  clockTimer = setInterval(() => {
    now.value = new Date();
  }, 1000);
});
onBeforeUnmount(() => {
  if (clockTimer) clearInterval(clockTimer);
});

/* ── 运行读数 ── */
const cpuUsage = computed(
  () =>
    props.summary?.performance?.cpuUsage ?? props.summary?.overview?.cpuUsage,
);
const memoryUsage = computed(
  () =>
    props.summary?.performance?.memoryUsage ??
    props.summary?.overview?.memoryUsage,
);
const uptimeMillis = computed(
  () =>
    props.summary?.runtime?.jvmUptimeMillis ??
    props.summary?.overview?.jvmUptimeMillis,
);

function clampPercent(value?: number) {
  return typeof value === 'number' ? Math.min(Math.max(value, 0), 100) : 0;
}

function formatPercent(value?: number) {
  return typeof value === 'number' ? `${value.toFixed(1)}%` : '--';
}

function formatUptime(ms?: number) {
  if (typeof ms !== 'number' || ms <= 0) return '--';
  const minutes = Math.floor(ms / 60_000);
  const days = Math.floor(minutes / 1440);
  const restHours = String(Math.floor((minutes % 1440) / 60)).padStart(2, '0');
  const restMinutes = String(minutes % 60).padStart(2, '0');
  return days > 0
    ? `${days}d ${restHours}:${restMinutes}`
    : `${restHours}:${restMinutes}`;
}

/** 色彩语义：70% 起关注、90% 起危险 */
function toneOf(percent?: number): Tone {
  if (typeof percent !== 'number') return 'muted';
  if (percent >= 90) return 'danger';
  if (percent >= 70) return 'warn';
  return 'ok';
}

const cells = computed<RailCell[]>(() => [
  {
    label: $t('page.dashboard.workspace.uptime'),
    tone: 'muted',
    value: formatUptime(uptimeMillis.value),
  },
  {
    label: $t('page.dashboard.workspace.cpuUsage'),
    percent: clampPercent(cpuUsage.value),
    tone: toneOf(cpuUsage.value),
    value: formatPercent(cpuUsage.value),
  },
  {
    label: $t('page.dashboard.workspace.memoryUsage'),
    percent: clampPercent(memoryUsage.value),
    tone: toneOf(memoryUsage.value),
    value: formatPercent(memoryUsage.value),
  },
]);

const TONE_TEXT: Record<Tone, string> = {
  danger: 'text-red-500 dark:text-red-400',
  muted: 'text-foreground',
  ok: 'text-foreground',
  warn: 'text-amber-600 dark:text-amber-400',
};

const TONE_BAR: Record<Tone, string> = {
  danger: 'bg-red-500',
  muted: 'bg-muted-foreground/50',
  ok: 'bg-emerald-500',
  warn: 'bg-amber-500',
};

function goInbox() {
  router.push('/notification-center').catch(() => {});
}
</script>

<template>
  <div class="space-y-2">
    <section class="ws-rail">
      <!-- 身份：谁在值班、收件箱是否有待办 -->
      <div class="ws-rail__identity">
        <PandaAvatar
          :src="userStore.userInfo?.avatar || preferences.app.defaultAvatar"
          class="size-9 shrink-0"
        />
        <div class="min-w-0">
          <div class="flex min-w-0 items-center gap-2">
            <h1
              class="truncate text-[15px] font-semibold tracking-tight text-foreground"
            >
              {{ greeting }}，{{ realName }}
            </h1>
          </div>
          <button
            v-if="unreadCount > 0"
            class="group mt-0.5 flex cursor-pointer items-center gap-1 text-[11px] text-primary"
            type="button"
            @click="goInbox"
          >
            {{
              $t('page.dashboard.workspace.unreadDigest', { n: unreadCount })
            }}
            <span
              aria-hidden="true"
              class="transition-transform duration-200 group-hover:translate-x-0.5"
              >→</span>
          </button>
          <p v-else class="mt-0.5 text-[11px] text-muted-foreground">
            {{ $t('page.dashboard.workspace.nothingTodo') }}
          </p>
        </div>
      </div>

      <!-- 读数：运行时长 / CPU / 内存 -->
      <div class="ws-rail__cells">
        <div v-for="cell in cells" :key="cell.label" class="ws-cell">
          <span class="ws-cell__label">{{ cell.label }}</span>
          <span class="ws-cell__value" :class="TONE_TEXT[cell.tone]">
            {{ loading ? '--' : cell.value }}
          </span>
          <span
            v-if="cell.percent !== undefined"
            class="ws-track"
            role="img"
            :aria-label="`${cell.label} ${cell.value}`"
          >
            <span
              class="ws-track__fill"
              :class="TONE_BAR[cell.tone]"
              :style="{ width: `${loading ? 0 : cell.percent}%` }"
            ></span>
          </span>
        </div>
      </div>

      <!-- 班次时钟 -->
      <div class="ws-rail__clock" aria-hidden="true">
        <span class="ws-clock">{{ clockText }}</span>
        <span class="ws-date">{{ dateText }}</span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.ws-rail {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: hsl(var(--card));
  border: 1px solid hsl(var(--border) / 70%);
  border-radius: 0.5rem;
}

.ws-rail__identity {
  display: flex;
  flex: 1 1 auto;
  gap: 0.75rem;
  align-items: center;
  min-width: 0;
  padding: 0.6875rem 0.875rem;
}

.ws-rail__cells {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  border-top: 1px solid hsl(var(--border) / 60%);
}

.ws-cell {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  justify-content: center;
  min-width: 0;
  padding: 0.5rem 0.75rem 0.4375rem;
}

.ws-cell__label {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 10px;
  color: hsl(var(--muted-foreground) / 75%);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.ws-cell__value {
  font-size: 15px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
}

.ws-track {
  display: block;
  height: 2px;
  margin-top: 0.1875rem;
  overflow: hidden;
  background: hsl(var(--border) / 70%);
  border-radius: 999px;
}

.ws-track__fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  transition: width 0.45s ease;
}

.ws-rail__clock {
  display: none;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  padding: 0.5rem 0.875rem;
  border-left: 1px solid hsl(var(--border) / 60%);
}

.ws-clock {
  font-size: 1.0625rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  color: hsl(var(--foreground));
  letter-spacing: 0.03em;
}

.ws-date {
  margin-top: 0.125rem;
  font-size: 10px;
  color: hsl(var(--muted-foreground) / 75%);
  white-space: nowrap;
}

@media (width >= 640px) {
  .ws-rail__cells {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .ws-rail__clock {
    display: flex;
  }
}

@media (width >= 768px) {
  .ws-rail {
    flex-direction: row;
    align-items: stretch;
  }

  .ws-rail__cells {
    flex: 0 0 auto;
    border-top: 0;
    border-left: 1px solid hsl(var(--border) / 60%);
  }

  .ws-cell + .ws-cell {
    border-left: 1px solid hsl(var(--border) / 45%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ws-track__fill {
    transition: none;
  }
}
</style>
