<script lang="ts" setup>
import type { DashboardApi } from '#/api/dashboard';
import type { SystemMonitorApi } from '#/api/monitor/system';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { getWorkspaceData } from '#/api/dashboard';
import { getSystemMonitorSummary } from '#/api/monitor/system';
import { $t } from '#/locales';
import { useNotificationStore } from '#/store';

import LoginActivity from './widgets/login-activity.vue';
import QuickNav from './widgets/quick-nav.vue';
import RecentNotifications from './widgets/recent-notifications.vue';
import SectionCard from './widgets/section-card.vue';
import StatusRail from './widgets/status-rail.vue';

const router = useRouter();
const notifStore = useNotificationStore();

const loading = ref(true);
const workspace = ref<DashboardApi.WorkspaceData>();
const systemSummary = ref<SystemMonitorApi.Summary>();

const unreadCount = computed(() => notifStore.unreadCount);

onMounted(async () => {
  // 登录动态与业务数据由 /dashboard/workspace 聚合带回；系统摘要统一走后端聚合接口
  // （宿主 OSHI 清点与 Micrometer 运行指标在服务端单点组装），前端只消费一次请求。
  const [workspaceResult, summaryResult] = await Promise.allSettled([
    getWorkspaceData(),
    getSystemMonitorSummary(),
  ]);
  workspace.value =
    workspaceResult.status === 'fulfilled' ? workspaceResult.value : undefined;
  systemSummary.value =
    summaryResult.status === 'fulfilled'
      ? summaryResult.value
      : workspace.value?.systemInfo;
  loading.value = false;
});

async function handleMarkAllAsRead() {
  await notifStore.handleMarkAllAsRead();
}

function goNotificationCenter() {
  router.push('/notification-center').catch(() => {});
}
</script>

<template>
  <div class="min-h-full p-3 md:p-4" data-dashboard="workspace">
    <div class="flex flex-col gap-3">
      <!-- 值班台仪表带：身份与班次时钟、运行读数 -->
      <StatusRail :loading="loading" :summary="systemSummary" />

      <div class="grid grid-cols-1 gap-3 xl:grid-cols-12">
        <div class="space-y-3 xl:col-span-8">
          <SectionCard
            icon="ion:mail-unread-outline"
            :title="$t('page.dashboard.workspace.inbox')"
          >
            <template #actions>
              <button
                v-if="unreadCount > 0"
                class="shrink-0 cursor-pointer rounded px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-primary/[0.06] hover:text-primary focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:outline-none"
                type="button"
                @click="handleMarkAllAsRead"
              >
                {{ $t('page.notification.markAllRead') }}
              </button>
              <button
                class="shrink-0 cursor-pointer rounded px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-primary/[0.06] hover:text-primary focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:outline-none"
                type="button"
                @click="goNotificationCenter"
              >
                {{ $t('page.dashboard.workspace.viewAll') }} →
              </button>
            </template>
            <RecentNotifications />
          </SectionCard>
        </div>

        <div class="space-y-3 xl:col-span-4">
          <SectionCard
            icon="ion:log-in-outline"
            :title="$t('page.dashboard.workspace.recentLogins')"
          >
            <LoginActivity :loading="loading" :logs="workspace?.loginLogs" />
          </SectionCard>

          <SectionCard
            icon="ion:grid-outline"
            :title="$t('page.dashboard.workspace.quickNav')"
          >
            <QuickNav />
          </SectionCard>
        </div>
      </div>
    </div>
  </div>
</template>
