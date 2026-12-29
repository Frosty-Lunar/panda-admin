<script lang="ts" setup>
import type { LoginLogApi } from '#/api/monitor/login-log';
import type { DictTagColor } from '#/utils/dict';

import { computed, onMounted } from 'vue';

import { useAccess } from '@panda/access';

import { $t } from '#/locales';
import { ensureDictsLoaded, getDictLabel, getDictTagProps } from '#/utils/dict';
import { MONITOR_PERMISSION_CODES } from '#/views/monitor/shared/permission-codes';

interface Props {
  /** 页面级聚合数据加载中 */
  loading?: boolean;
  /** 聚合接口带回的当前用户最近登录记录 */
  logs?: LoginLogApi.LoginLog[];
}

const props = withDefaults(defineProps<Props>(), {
  loading: false,
  logs: () => [],
});

const DICT_TYPE = {
  LOGIN_STATUS: 'login_status',
  LOGIN_TYPE: 'login_type',
} as const;

const { hasAccessByCodes } = useAccess();

const canViewLoginLogs = computed(() =>
  hasAccessByCodes([MONITOR_PERMISSION_CODES.loginLog.page]),
);

/** 数据由工作台聚合接口统一提供（仅本人记录），组件只负责字典与渲染。 */
const logs = computed(() => (canViewLoginLogs.value ? props.logs : []));

onMounted(() => {
  // 字典只影响状态点颜色与类型文案，与页面级聚合请求并行加载，不增加往返。
  void ensureDictsLoaded([DICT_TYPE.LOGIN_STATUS, DICT_TYPE.LOGIN_TYPE]).catch(
    () => {},
  );
});

const typeLabel = (type?: number) =>
  type === undefined ? '--' : getDictLabel(DICT_TYPE.LOGIN_TYPE, type);

/** 状态圆点：成功=绿、失败=红、其余=灰，比整行徽章更轻、更适合扫视。 */
const statusDotClass = (status?: number) => {
  if (status === undefined) return 'bg-muted-foreground/40';
  const { color } = getDictTagProps(DICT_TYPE.LOGIN_STATUS, status) as {
    color?: DictTagColor;
  };
  if (color === 'success' || color === 'green') return 'bg-emerald-500';
  if (color === 'error' || color === 'red') return 'bg-red-400';
  if (color === 'warning') return 'bg-amber-500';
  return 'bg-muted-foreground/40';
};

/**
 * 时间轴按"时刻"阅读：今天只给时分，往日补月-日。
 * 服务端可能输出 `YYYY-MM-DD HH:mm:ss` 或 ISO `T` 形式，两种都兼容。
 */
function splitLoginTime(raw?: string) {
  if (!raw) return { day: '', time: '--' };
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/.exec(raw);
  if (!match) return { day: '', time: raw };
  const [, year, month, dayOfMonth, hourMinute] = match;
  const today = new Date();
  const isToday =
    today.getFullYear() === Number(year) &&
    today.getMonth() + 1 === Number(month) &&
    today.getDate() === Number(dayOfMonth);
  return {
    day: isToday ? '' : `${month}-${dayOfMonth}`,
    time: hourMinute ?? '--',
  };
}

const rows = computed(() =>
  logs.value.map((log) => ({ log, ...splitLoginTime(log.loginTime) })),
);
</script>

<template>
  <div>
    <div
      v-if="loading"
      class="rounded-md bg-muted/30 py-5 text-center text-sm text-muted-foreground"
    >
      {{ $t('page.dashboard.workspace.loading') }}
    </div>
    <div
      v-else-if="rows.length === 0"
      class="rounded-md border border-dashed border-border/70 bg-muted/30 py-5 text-center text-sm text-muted-foreground"
    >
      {{ $t('page.dashboard.workspace.noRecords') }}
    </div>
    <!-- 登录时间线：时间在左、状态点在轴、地点与终端在右，按时间倒序阅读 -->
    <div v-else class="ws-log">
      <div v-for="(row, index) in rows" :key="row.log.id" class="ws-log__row">
        <div class="ws-log__time">
          <span class="ws-log__clock">{{ row.time }}</span>
          <span v-if="row.day" class="ws-log__day">{{ row.day }}</span>
        </div>
        <div class="ws-log__axis" aria-hidden="true">
          <span
            class="ws-log__dot"
            :class="statusDotClass(row.log.loginStatus)"
          ></span>
          <span v-if="index < rows.length - 1" class="ws-log__line"></span>
        </div>
        <div class="ws-log__body">
          <div class="flex min-w-0 items-center gap-1.5">
            <span class="truncate text-[13px] leading-5 text-foreground">
              {{ row.log.loginLocation || row.log.loginIp || '--' }}
            </span>
            <span
              v-if="row.log.online"
              class="shrink-0 rounded border border-green-500/20 bg-green-500/10 px-1.5 py-px text-[10px] leading-4 text-green-600 dark:text-green-400"
            >
              {{ $t('page.dashboard.workspace.online') }}
            </span>
          </div>
          <div
            class="mt-0.5 flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground/70"
          >
            <span class="max-w-[150px] truncate">{{
              row.log.browser || '--'
            }}</span>
            <span class="text-muted-foreground/40">·</span>
            <span class="truncate">{{ typeLabel(row.log.loginType) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ws-log__row {
  display: flex;
  gap: 0.5rem;
  align-items: stretch;
}

.ws-log__time {
  display: flex;
  flex: 0 0 2.75rem;
  flex-direction: column;
  align-items: flex-end;
  padding-top: 0.0625rem;
}

.ws-log__clock {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
  color: hsl(var(--muted-foreground));
}

.ws-log__day {
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
  color: hsl(var(--muted-foreground) / 55%);
}

.ws-log__axis {
  position: relative;
  display: flex;
  flex: 0 0 0.375rem;
  flex-direction: column;
  align-items: center;
  padding-top: 0.4375rem;
}

.ws-log__dot {
  position: relative;
  z-index: 1;
  width: 0.375rem;
  height: 0.375rem;
  border-radius: 999px;
  box-shadow: 0 0 0 2px hsl(var(--card));
}

.ws-log__line {
  flex: 1 1 auto;
  width: 1px;
  margin-top: 2px;
  background: hsl(var(--border) / 70%);
}

.ws-log__body {
  flex: 1 1 auto;
  min-width: 0;
  padding-bottom: 0.5rem;
}

.ws-log__row:last-child .ws-log__body {
  padding-bottom: 0;
}
</style>
