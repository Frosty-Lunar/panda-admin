<script lang="ts" setup>
import type { LoginLogApi } from '#/api/monitor/login-log';

import { computed, onBeforeUnmount, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';
import { formatDateTime } from '@panda/utils';

import {
  PandaDescriptions,
  PandaDescriptionsItem,
  Spinner,
} from '@panda-core/shadcn-ui';

import { getLoginLog } from '#/api/monitor/login-log';
import { CRUD_FORM_DRAWER_CLASS, StatusBadge } from '#/components/data-table';
import { $t } from '#/locales';
import { ensureDictsLoaded, getDictLabel, getDictTagProps } from '#/utils/dict';
import { toDictTone } from '#/utils/dict-tone';

import { DICT_TYPE } from '../data';
import { formatLoginLogDuration } from '../utils';

const loading = ref(false);
const logDetail = ref<LoginLogApi.LoginLog | null>(null);
const now = ref(Date.now());
let timer: null | ReturnType<typeof setInterval> = null;

type BadgeTone =
  | 'danger'
  | 'default'
  | 'info'
  | 'muted'
  | 'success'
  | 'warning';

/** 字典色名（antd 口径）收敛成状态胶囊的语义色 */
function dictTone(typeCode: string, value: unknown): BadgeTone {
  const tone = toDictTone(
    getDictTagProps(typeCode, (value ?? '') as number | string).color,
  );
  return tone === 'destructive' ? 'danger' : tone;
}

const isOnline = computed(() => {
  return logDetail.value?.online === true;
});

function startDurationTimer() {
  if (timer) return;
  timer = setInterval(() => {
    now.value = Date.now();
  }, 1000);
}

function stopDurationTimer() {
  if (!timer) return;
  clearInterval(timer);
  timer = null;
}

const durationDisplay = computed(() => {
  if (!logDetail.value) return '-';
  // 在线用户优先实时计算，避免使用打开弹窗时后端返回的静态时长
  if (isOnline.value && logDetail.value.loginTime) {
    const loginTime = new Date(logDetail.value.loginTime).getTime();
    if (Number.isNaN(loginTime)) return '-';
    const diffSeconds = Math.max(0, Math.floor((now.value - loginTime) / 1000));
    return formatLoginLogDuration(diffSeconds);
  }
  // 离线用户优先使用后端格式化结果
  if (logDetail.value.durationFormatted) {
    return logDetail.value.durationFormatted;
  }
  if (
    logDetail.value.duration !== null &&
    logDetail.value.duration !== undefined
  ) {
    return formatLoginLogDuration(logDetail.value.duration);
  }
  return '-';
});

const [Drawer, drawerApi] = usePandaDrawer<LoginLogApi.LoginLog>({
  footer: false,
  showConfirmButton: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      stopDurationTimer();
      logDetail.value = null;
      return;
    }
    startDurationTimer();
    const data = drawerApi.getData();
    if (!data?.id) return;
    loading.value = true;
    try {
      await ensureDictsLoaded([DICT_TYPE.LOGIN_TYPE, DICT_TYPE.LOGIN_STATUS]);
      logDetail.value = await getLoginLog(data.id);
    } finally {
      loading.value = false;
    }
  },
});

onBeforeUnmount(stopDurationTimer);
</script>

<template>
  <Drawer
    :title="$t('page.monitor.loginLog.detailTitle')"
    :class="CRUD_FORM_DRAWER_CLASS"
    :footer="false"
  >
    <div
      v-if="loading"
      class="flex items-center gap-2 text-sm text-muted-foreground"
    >
      <Spinner class="size-4" />
      加载中…
    </div>

    <div v-else class="space-y-6">
      <!-- 用户信息 -->
      <div>
        <div class="mb-2 text-base font-medium text-gray-700">
          {{ $t('page.monitor.loginLog.userInfoSection') }}
        </div>
        <PandaDescriptions
          :column="{ xs: 1, sm: 2, md: 3 }"
          bordered
          size="small"
        >
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.username')">
            {{ logDetail?.username || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.realName')">
            {{ logDetail?.realName || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.userId')">
            {{ logDetail?.userId || '-' }}
          </PandaDescriptionsItem>
        </PandaDescriptions>
      </div>

      <!-- 登录信息 -->
      <div>
        <div class="mb-2 text-base font-medium text-gray-700">
          {{ $t('page.monitor.loginLog.loginInfoSection') }}
        </div>
        <PandaDescriptions :column="{ xs: 1, sm: 2 }" bordered size="small">
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.loginIp')">
            {{ logDetail?.loginIp || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem
            :label="$t('page.monitor.loginLog.loginLocation')"
          >
            {{ logDetail?.loginLocation || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.browser')">
            {{ logDetail?.browser || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.os')">
            {{ logDetail?.os || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.loginType')">
            <StatusBadge
              v-if="logDetail?.loginType"
              :tone="dictTone(DICT_TYPE.LOGIN_TYPE, logDetail.loginType)"
            >
              {{ getDictLabel(DICT_TYPE.LOGIN_TYPE, logDetail.loginType) }}
            </StatusBadge>
            <span v-else>-</span>
          </PandaDescriptionsItem>
          <PandaDescriptionsItem
            :label="$t('page.monitor.loginLog.loginStatus')"
          >
            <StatusBadge
              v-if="logDetail?.loginStatus !== undefined"
              :tone="dictTone(DICT_TYPE.LOGIN_STATUS, logDetail.loginStatus)"
            >
              {{ getDictLabel(DICT_TYPE.LOGIN_STATUS, logDetail.loginStatus) }}
            </StatusBadge>
            <span v-else>-</span>
          </PandaDescriptionsItem>
        </PandaDescriptions>
      </div>

      <!-- 时间信息 -->
      <div>
        <div class="mb-2 text-base font-medium text-gray-700">
          {{ $t('page.monitor.loginLog.timeInfoSection') }}
        </div>
        <PandaDescriptions :column="{ xs: 1, sm: 2 }" bordered size="small">
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.loginTime')">
            {{ formatDateTime(logDetail?.loginTime) || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem
            :label="$t('page.monitor.loginLog.logoutTime')"
          >
            {{ formatDateTime(logDetail?.logoutTime) || '-' }}
          </PandaDescriptionsItem>
          <PandaDescriptionsItem :label="$t('page.monitor.loginLog.duration')">
            <span class="flex items-center gap-2">
              {{ durationDisplay }}
              <StatusBadge v-if="isOnline" tone="info">
                {{ $t('page.monitor.loginLog.onlineStatus') }}
              </StatusBadge>
            </span>
          </PandaDescriptionsItem>
        </PandaDescriptions>
      </div>

      <!-- 消息信息 -->
      <div v-if="logDetail?.loginMessage">
        <div class="mb-2 text-base font-medium text-gray-700">
          {{ $t('page.monitor.loginLog.messageInfoSection') }}
        </div>
        <PandaDescriptions :column="1" bordered size="small">
          <PandaDescriptionsItem
            :label="$t('page.monitor.loginLog.loginMessage')"
          >
            {{ logDetail.loginMessage }}
          </PandaDescriptionsItem>
        </PandaDescriptions>
      </div>
    </div>
  </Drawer>
</template>
