<script lang="ts" setup>
import {
  computed,
  defineComponent,
  onUnmounted,
  provide,
  ref,
  watch,
} from 'vue';
import { useRouter } from 'vue-router';

import { AuthenticationLoginExpiredModal } from '@panda/common-ui';
import { useWatermark } from '@panda/hooks';
import { BasicLayout, LockScreen, UserDropdown } from '@panda/layouts';
import { preferences, usePreferences } from '@panda/preferences';
import { useAccessStore, useUserStore } from '@panda/stores';

import {
  preferenceSyncState,
  resetUiPreferenceScope,
  retryUiPreferences,
} from '#/cloud-ui-preferences';
import { $t } from '#/locales';
import { useAuthStore } from '#/store';
import LoginForm from '#/views/_core/authentication/login.vue';

import AnnouncementPopup from './widgets/announcement-popup.vue';
import AppNotification from './widgets/app-notification.vue';

/** 偏好抽屉顶部说明卡片已移除；仅保留云端偏好重置能力（清缓存 & 退出登录时使用） */
const PreferencesIntegrationEmpty = defineComponent({
  name: 'PreferencesIntegrationEmpty',
  render: () => null,
});

provide('panda-preferences-integration', {
  component: PreferencesIntegrationEmpty,
  retry: retryUiPreferences,
  reset: async () => {
    await resetUiPreferenceScope('all');
    return preferenceSyncState.status === 'saved';
  },
  syncStatus: preferenceSyncState,
});

const router = useRouter();
const userStore = useUserStore();
const authStore = useAuthStore();
const accessStore = useAccessStore();
const { destroyWatermark, updateWatermark } = useWatermark();
const { isDark } = usePreferences();

const menus = computed(() => {
  const items: Array<{
    handler: () => void;
    icon: string;
    text: string;
  }> = [
    {
      handler: () => {
        router.push({ name: 'Profile' });
      },
      icon: 'lucide:user',
      text: $t('page.auth.profile'),
    },
    {
      handler: () => {
        router.push({ name: 'NotificationCenter' });
      },
      icon: 'lucide:bell',
      text: $t('page.notification.title'),
    },
  ];
  // 退出按钮默认在顶栏（偏好 header）。偏好抽屉已精简，用户无处调整，
  // 因此当偏好不是 user-dropdown 时在下拉里补一个退出入口；若是 user-dropdown，
  // 组件会渲染内置退出项（带确认弹窗），此处不重复添加。
  if (preferences.widget.logoutButtonPosition !== 'user-dropdown') {
    items.push({
      handler: () => void handleLogout(),
      icon: 'lucide:log-out',
      text: $t('common.logout'),
    });
  }
  return items;
});

const avatar = computed(() => {
  return userStore.userInfo?.avatar ?? preferences.app.defaultAvatar;
});

async function handleLogout() {
  await authStore.logout(false);
}

/** 水印时间按本人时区渲染，token 与偏好设置中的时间格式一一对应 */
function formatWatermarkTime(
  date: Date,
  format: string,
  timezone: string,
): string {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-CA', {
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
      minute: '2-digit',
      month: '2-digit',
      second: '2-digit',
      timeZone: timezone || 'Asia/Shanghai',
      year: 'numeric',
    }).formatToParts(date);
  } catch {
    parts = new Intl.DateTimeFormat('en-CA', {
      day: '2-digit',
      hour: '2-digit',
      hour12: false,
      minute: '2-digit',
      month: '2-digit',
      second: '2-digit',
      year: 'numeric',
    }).formatToParts(date);
  }
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  const tokens: Record<string, string> = {
    DD: value('day'),
    HH: value('hour'),
    MM: value('month'),
    YYYY: value('year'),
    mm: value('minute'),
    ss: value('second'),
  };
  return format.replaceAll(
    /(?:YYYY|MM|DD|HH|mm|ss)/g,
    (token) => tokens[token] ?? token,
  );
}

/** 每秒跳动的时间，仅在水印+时间都开启时运行 */
const watermarkNow = ref(new Date());
let watermarkTimer: ReturnType<typeof setInterval> | undefined;

function stopWatermarkTimer() {
  if (watermarkTimer) {
    clearInterval(watermarkTimer);
    watermarkTimer = undefined;
  }
}

const watermarkLines = computed(() => {
  if (!preferences.app.watermark) {
    return '';
  }
  const {
    watermarkContent,
    watermarkShowAccount,
    watermarkShowName,
    watermarkShowTime,
    watermarkTimeFormat,
    timezone,
  } = preferences.app;
  const lines: string[] = [];
  const custom = watermarkContent?.trim();
  if (custom) {
    lines.push(custom);
  }
  const name =
    userStore.userInfo?.realName || userStore.userInfo?.username || '';
  const account = userStore.userInfo?.username || '';
  if (watermarkShowName && watermarkShowAccount) {
    lines.push(
      name && account && name !== account
        ? `${name}(${account})`
        : name || account,
    );
  } else if (watermarkShowName) {
    lines.push(name);
  } else if (watermarkShowAccount) {
    lines.push(account);
  }
  if (watermarkShowTime) {
    lines.push(
      formatWatermarkTime(watermarkNow.value, watermarkTimeFormat, timezone),
    );
  }
  return lines.filter(Boolean).join('\n');
});

watch(
  () => ({
    enable: preferences.app.watermark,
    isDark: isDark.value,
    lines: watermarkLines.value,
    mode: preferences.app.watermarkMode,
    showTime: preferences.app.watermarkShowTime,
  }),
  async ({ enable, isDark: isDarkValue, lines, mode, showTime }) => {
    if (enable && showTime) {
      if (!watermarkTimer) {
        watermarkTimer = setInterval(() => {
          watermarkNow.value = new Date();
        }, 1000);
      }
    } else {
      stopWatermarkTimer();
    }

    if (enable && lines) {
      // 明水印随浅色/深色主题切换颜色；暗水印肉眼几乎不可见，不影响阅读
      let watermarkColor = 'rgba(0, 0, 0, 0.1)';
      if (mode === 'dark') {
        watermarkColor = 'rgba(0, 0, 0, 0.015)';
      } else if (isDarkValue) {
        watermarkColor = 'rgba(255, 255, 255, 0.12)';
      }

      await updateWatermark({
        advancedStyle: {
          colorStops: [
            {
              color: watermarkColor,
              offset: 0,
            },
            {
              color: watermarkColor,
              offset: 1,
            },
          ],
          type: 'linear',
        },
        content: lines,
      });
    } else {
      destroyWatermark();
    }
  },
  {
    immediate: true,
  },
);

onUnmounted(stopWatermarkTimer);
</script>

<template>
  <BasicLayout
    @clear-preferences-and-logout="handleLogout"
    @logout="handleLogout"
  >
    <template #user-dropdown>
      <UserDropdown
        :avatar
        :menus
        :text="userStore.userInfo?.realName"
        :description="userStore.userInfo?.email || ''"
        @logout="handleLogout"
        @clear-preferences-and-logout="handleLogout"
      />
    </template>
    <template #notification>
      <AnnouncementPopup />
      <AppNotification />
    </template>
    <template #extra>
      <AuthenticationLoginExpiredModal
        v-model:open="accessStore.loginExpired"
        :avatar
      >
        <LoginForm />
      </AuthenticationLoginExpiredModal>
    </template>
    <template #lock-screen>
      <LockScreen :avatar @to-login="handleLogout" />
    </template>
  </BasicLayout>
</template>
