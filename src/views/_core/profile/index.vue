<script setup lang="ts">
// Oxfmt and the Vue ESLint preset disagree on presentation-only multiline tag breaks.
/* eslint-disable vue/html-closing-bracket-newline, vue/multiline-html-element-content-newline */
import type { ProfileTab } from '@panda/common-ui';

import type { LoginLogApi } from '#/api/monitor/login-log';
import type { NotificationApi } from '#/api/notification';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { PandaIcon, Profile } from '@panda/common-ui';
import { useUserStore } from '@panda/stores';

import { message } from '@panda-core/shadcn-ui';
import {
  Button,
  Empty,
  EmptyDescription,
  EmptyHeader,
  Pagination,
  PaginationContent,
  PaginationNext,
  PaginationPrevious,
} from '@panda-core/shadcn-ui';

import { getMyLoginLogsApi, updateProfileApi } from '#/api/core/auth';
import { getUserInfoApi } from '#/api/core/user';
import { getMyNotifications, getMyStats, markAsRead } from '#/api/notification';
import { uploadFileApi } from '#/api/system/file';
import { StatusBadge } from '#/components/data-table';
import { NOTIFICATION_DICT_TYPE } from '#/constants/notification-dict';
import { $t } from '#/locales';
import { ensureDictsLoaded, getDictLabel } from '#/utils/dict';

import ProfileBase from './base-setting.vue';
import ProfilePasswordSetting from './password-setting.vue';

const userStore = useUserStore();
const router = useRouter();
const tabsValue = ref('basic');

const notificationLoading = ref(true);
const notificationError = ref(false);
const loginLogLoading = ref(true);
const loginLogError = ref(false);
const latestNotifications = ref<NotificationApi.NotificationItemVO[]>([]);
const recentLoginLogs = ref<LoginLogApi.LoginLog[]>([]);
const loginLogPage = ref(1);
const loginLogPageSize = 5;
const loginLogTotal = ref(0);

const tabs = computed<ProfileTab[]>(() => [
  {
    description: $t('profile.tabBasicDescriptionExtended'),
    icon: 'lucide:user-round',
    label: $t('profile.tabBasic'),
    value: 'basic',
  },
  {
    description: $t('profile.tabPasswordDescription'),
    icon: 'lucide:shield-check',
    label: $t('profile.tabPassword'),
    value: 'password',
  },
  {
    description: $t('profile.tabNotificationDescription'),
    icon: 'lucide:bell-dot',
    label: $t('profile.tabNotification'),
    value: 'notification',
  },
  {
    description: $t('profile.myLoginLogsDescription'),
    icon: 'lucide:history',
    label: $t('profile.tabLoginLog'),
    value: 'login-log',
  },
]);

const notificationStats = ref<NotificationApi.StatsResult>({
  unreadCount: 0,
});

const notificationStatCards = computed(() => [
  {
    icon: 'lucide:bell-dot',
    label: $t('profile.unreadNotifications'),
    value: notificationStats.value.unreadCount,
  },
]);

const profileUserInfo = computed(() =>
  userStore.userInfo
    ? {
        ...userStore.userInfo,
        contactAddress: userStore.userInfo.contactAddress ?? '',
        email: userStore.userInfo.email ?? '',
        introduction: userStore.userInfo.introduction ?? '',
        mobile: userStore.userInfo.mobile ?? '',
      }
    : null,
);

function stripHtml(html?: string) {
  return (html ?? '')
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim();
}

function notificationPreview(item: NotificationApi.NotificationItemVO) {
  return stripHtml(item.message) || item.title;
}

function notificationPriorityLabel(
  priority: NotificationApi.NotificationPriority,
) {
  return getDictLabel(NOTIFICATION_DICT_TYPE.PRIORITY, priority);
}

function loginStatusLabel(status?: number) {
  if (status === 1) return $t('profile.loginSuccess');
  if (status === 0) return $t('profile.loginFailure');
  return '-';
}

function loginStatusTone(status?: number) {
  if (status === 1) return 'success' as const;
  if (status === 0) return 'danger' as const;
  return 'muted' as const;
}

function goNotificationCenter() {
  router.push('/notification-center').catch(() => {});
}

async function loadNotifications() {
  notificationLoading.value = true;
  notificationError.value = false;
  try {
    await ensureDictsLoaded([NOTIFICATION_DICT_TYPE.PRIORITY]);
    const [stats, notifications] = await Promise.all([
      getMyStats(),
      getMyNotifications({ limit: 5 }),
    ]);
    notificationStats.value = {
      unreadCount: stats?.unreadCount ?? 0,
    };
    latestNotifications.value = notifications ?? [];
  } catch {
    notificationError.value = true;
    notificationStats.value = {
      unreadCount: 0,
    };
    latestNotifications.value = [];
  } finally {
    notificationLoading.value = false;
  }
}

async function loadRecentLoginLogs(page = loginLogPage.value) {
  loginLogLoading.value = true;
  loginLogError.value = false;
  try {
    const result = await getMyLoginLogsApi({
      pageNo: page,
      pageSize: loginLogPageSize,
    });
    loginLogPage.value = page;
    recentLoginLogs.value = result?.records ?? [];
    loginLogTotal.value = result?.total ?? 0;
  } catch {
    loginLogError.value = true;
    recentLoginLogs.value = [];
    loginLogTotal.value = 0;
  } finally {
    loginLogLoading.value = false;
  }
}

async function handleNotificationClick(
  item: NotificationApi.NotificationItemVO,
) {
  if (!item.isRead) {
    try {
      await markAsRead(item.id);
      await loadNotifications();
    } catch {
      // Reading the detail remains available even if marking as read fails.
    }
  }
  goNotificationCenter();
}

async function handleAvatarChange(blob: Blob) {
  try {
    const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' });
    const uploadResult = await uploadFileApi(file, 'avatar');
    await updateProfileApi({ avatar: uploadResult.url });
    userStore.setUserInfo(await getUserInfoApi());
    message.success($t('profile.avatarUpdateSuccess'));
  } catch {
    message.error($t('profile.avatarUpdateFailure'));
  }
}

onMounted(() => {
  void loadNotifications();
  void loadRecentLoginLogs();
});
</script>

<template>
  <Profile
    v-model:model-value="tabsValue"
    :tabs="tabs"
    :title="$t('profile.title')"
    :user-info="profileUserInfo"
    @avatar-change="handleAvatarChange"
  >
    <template #content>
      <section
        v-if="tabsValue === 'basic'"
        class="profile-section"
        aria-labelledby="profile-basic-title"
      >
        <header class="profile-section__header">
          <span class="profile-section__icon"
            ><PandaIcon icon="lucide:user-round" class="size-5"
          /></span>
          <div>
            <h2 id="profile-basic-title" class="profile-section__title">
              {{ $t('profile.tabBasic') }}
            </h2>
            <p class="profile-section__description">
              {{ $t('profile.tabBasicDescriptionExtended') }}
            </p>
          </div>
        </header>
        <div class="profile-section__body"><ProfileBase /></div>
      </section>

      <section
        v-else-if="tabsValue === 'password'"
        class="profile-section"
        aria-labelledby="profile-password-title"
      >
        <header class="profile-section__header">
          <span class="profile-section__icon"
            ><PandaIcon icon="lucide:shield-check" class="size-5"
          /></span>
          <div>
            <h2 id="profile-password-title" class="profile-section__title">
              {{ $t('profile.tabPassword') }}
            </h2>
            <p class="profile-section__description">
              {{ $t('profile.tabPasswordDescription') }}
            </p>
          </div>
        </header>
        <div class="profile-section__body"><ProfilePasswordSetting /></div>
      </section>

      <section
        v-else-if="tabsValue === 'notification'"
        class="profile-section"
        aria-labelledby="profile-notification-title"
      >
        <header
          class="profile-section__header profile-section__header--actions"
        >
          <div class="flex min-w-0 gap-3">
            <span class="profile-section__icon"
              ><PandaIcon icon="lucide:bell-dot" class="size-5"
            /></span>
            <div>
              <h2
                id="profile-notification-title"
                class="profile-section__title"
              >
                {{ $t('profile.tabNotification') }}
              </h2>
              <p class="profile-section__description">
                {{ $t('profile.tabNotificationDescription') }}
              </p>
            </div>
          </div>
          <Button class="min-h-11" variant="link" @click="goNotificationCenter">
            {{ $t('profile.viewNotificationCenter') }}
          </Button>
        </header>
        <div class="profile-section__body space-y-5">
          <div v-if="notificationLoading" class="profile-state">
            {{ $t('profile.loadingNotifications') }}
          </div>
          <div
            v-else-if="notificationError"
            class="profile-state profile-state--error"
            role="alert"
          >
            <span>{{ $t('profile.notificationLoadError') }}</span
            ><Button class="min-h-11" variant="outline" @click="loadNotifications">
              {{ $t('profile.retry') }}
            </Button>
          </div>
          <template v-else>
            <div class="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
              <div
                v-for="card in notificationStatCards"
                :key="card.label"
                class="rounded-xl border border-border/70 bg-muted/20 p-4"
              >
                <div
                  class="flex items-center justify-between gap-3 text-sm text-muted-foreground"
                >
                  <span>{{ card.label }}</span
                  ><PandaIcon :icon="card.icon" class="size-4 text-primary" />
                </div>
                <div class="mt-3 text-2xl font-semibold text-foreground">
                  {{ card.value }}
                </div>
              </div>
            </div>
            <Empty v-if="latestNotifications.length === 0" class="py-8">
              <EmptyHeader>
                <EmptyDescription>{{ $t('profile.emptyNotifications') }}</EmptyDescription>
              </EmptyHeader>
            </Empty>
            <div
              v-else
              class="divide-y divide-border/70 overflow-hidden rounded-xl border border-border/70"
            >
              <button
                v-for="item in latestNotifications"
                :key="item.id"
                type="button"
                class="flex min-h-14 w-full cursor-pointer items-start gap-3 px-4 py-3 text-left outline-none transition-colors duration-200 hover:bg-accent/50 focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                @click="handleNotificationClick(item)"
              >
                <span
                  class="mt-1 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
                  ><PandaIcon icon="lucide:bell" class="size-4"
                /></span>
                <span class="min-w-0 flex-1"
                  ><span class="flex flex-wrap items-center gap-2"
                    ><span
                      class="text-sm text-foreground"
                      :class="{ 'font-semibold': !item.isRead }"
                      >{{ item.title }}</span
                    ><StatusBadge
                      v-if="item.priority !== 'NORMAL'"
                      tone="warning"
                      >{{ notificationPriorityLabel(item.priority) }}</StatusBadge
                    ></span
                  ><span
                    class="mt-1 line-clamp-2 block text-xs leading-5 text-muted-foreground"
                    >{{ notificationPreview(item) }}</span
                  ></span
                >
                <span
                  class="hidden shrink-0 text-xs text-muted-foreground sm:block"
                  >{{ item.date }}</span
                >
              </button>
            </div>
          </template>
        </div>
      </section>

      <section
        v-else
        class="profile-section"
        aria-labelledby="profile-login-title"
      >
        <header class="profile-section__header">
          <span class="profile-section__icon"
            ><PandaIcon icon="lucide:history" class="size-5"
          /></span>
          <div>
            <h2 id="profile-login-title" class="profile-section__title">
              {{ $t('profile.tabLoginLog') }}
            </h2>
            <p class="profile-section__description">
              {{ $t('profile.myLoginLogsDescription') }}
            </p>
          </div>
        </header>
        <div class="profile-section__body profile-section__body--login">
          <div v-if="loginLogLoading" class="profile-state">
            {{ $t('profile.loadingLoginLogs') }}
          </div>
          <div
            v-else-if="loginLogError"
            class="profile-state profile-state--error"
            role="alert"
          >
            <span>{{ $t('profile.loginLogLoadError') }}</span
            ><Button class="min-h-11" variant="outline" @click="loadRecentLoginLogs()">
              {{ $t('profile.retry') }}
            </Button>
          </div>
          <Empty v-else-if="recentLoginLogs.length === 0" class="py-8">
            <EmptyHeader>
              <EmptyDescription>{{ $t('profile.emptyLoginLogs') }}</EmptyDescription>
            </EmptyHeader>
          </Empty>
          <div v-else class="login-log-layout">
            <div class="login-log-list">
              <div
                class="divide-y divide-border/70 overflow-hidden rounded-xl border border-border/70"
              >
                <article
                  v-for="log in recentLoginLogs"
                  :key="log.id"
                  class="grid min-w-0 gap-3 p-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(180px,0.7fr)]"
                >
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-medium text-foreground"
                        >{{ log.browser || '-' }} · {{ log.os || '-' }}</span
                      ><StatusBadge :tone="loginStatusTone(log.loginStatus)">
                        {{ loginStatusLabel(log.loginStatus) }}</StatusBadge
                      ><StatusBadge :tone="log.online ? 'info' : 'muted'">
                        {{
                          log.online
                            ? $t('profile.online')
                            : $t('profile.offline')
                        }}
                      </StatusBadge>
                    </div>
                    <dl
                      class="mt-3 grid gap-x-4 gap-y-2 text-xs sm:grid-cols-2"
                    >
                      <div>
                        <dt class="text-muted-foreground">
                          {{ $t('profile.loginIp') }}
                        </dt>
                        <dd class="mt-0.5 break-all text-foreground">
                          {{ log.loginIp || '-' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-muted-foreground">
                          {{ $t('profile.loginLocation') }}
                        </dt>
                        <dd class="mt-0.5 text-foreground">
                          {{ log.loginLocation || '-' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-muted-foreground">
                          {{ $t('profile.loginTime') }}
                        </dt>
                        <dd class="mt-0.5 text-foreground">
                          {{ log.loginTime || '-' }}
                        </dd>
                      </div>
                      <div>
                        <dt class="text-muted-foreground">
                          {{ $t('profile.logoutTime') }}
                        </dt>
                        <dd class="mt-0.5 text-foreground">
                          {{ log.logoutTime || '-' }}
                        </dd>
                      </div>
                    </dl>
                  </div>
                  <div class="rounded-lg bg-muted/30 p-3 lg:text-right">
                    <div class="text-xs text-muted-foreground">
                      {{ $t('profile.onlineDuration') }}
                    </div>
                    <div class="mt-1 font-medium text-foreground">
                      {{ log.durationFormatted || '-' }}
                    </div>
                    <div
                      v-if="log.loginMessage"
                      class="mt-2 text-xs leading-5 text-muted-foreground"
                    >
                      {{ log.loginMessage }}
                    </div>
                  </div>
                </article>
              </div>
            </div>
            <div
              v-if="loginLogTotal > loginLogPageSize"
              class="login-log-pagination mt-5 flex justify-end overflow-x-auto"
            >
              <Pagination
                :items-per-page="loginLogPageSize"
                :page="loginLogPage"
                :total="loginLogTotal"
                class="mx-0 w-auto"
                @update:page="loadRecentLoginLogs"
              >
                <PaginationContent>
                  <PaginationPrevious class="h-8 px-2" />
                  <span
                    class="px-2 text-sm tabular-nums text-muted-foreground"
                  >
                    {{ loginLogPage }} /
                    {{ Math.ceil(loginLogTotal / loginLogPageSize) }}
                  </span>
                  <PaginationNext class="h-8 px-2" />
                </PaginationContent>
              </Pagination>
            </div>
          </div>
        </div>
      </section>
    </template>
  </Profile>
</template>

<style scoped>
.profile-section {
  @apply min-w-0 overflow-hidden rounded-2xl border border-border/70 bg-background shadow-sm;
}

@media (min-width: 1024px) {
  .profile-section {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 0;
  }

  .profile-section__header {
    flex: 0 0 auto;
  }

  .profile-section__body {
    flex: 1 1 0%;
    min-height: 0;
    overflow-y: auto;
  }

  .profile-section__body--login {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .login-log-layout {
    display: flex;
    flex: 1 1 0%;
    flex-direction: column;
    min-height: 0;
  }

  .login-log-list {
    flex: 1 1 0%;
    min-height: 0;
    overflow-y: auto;
  }

  .login-log-pagination {
    flex: 0 0 auto;
    padding-top: 1.25rem;
    margin-top: 0;
  }
}

.profile-section__header {
  @apply flex min-w-0 items-start gap-3 border-b border-border/70 px-4 py-5 sm:px-6;
}

.profile-section__header--actions {
  @apply flex-col justify-between gap-3 sm:flex-row sm:items-center;
}

.profile-section__icon {
  @apply flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary;
}

.profile-section__title {
  @apply text-lg font-semibold text-foreground;
}

.profile-section__description {
  @apply mt-1 text-sm leading-5 text-muted-foreground;
}

.profile-section__body {
  @apply min-w-0 p-4 sm:p-6;
}

.profile-state {
  @apply flex min-h-32 items-center justify-center text-sm text-muted-foreground;
}

.profile-state--error {
  @apply flex-col gap-3 text-destructive;
}

@media (prefers-reduced-motion: reduce) {
  .profile-section * {
    transition-duration: 0.01ms !important;
  }
}
</style>
