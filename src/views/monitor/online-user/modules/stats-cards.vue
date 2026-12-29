<script lang="ts" setup>
import type { OnlineUserApi } from '#/api/monitor/online-user';

import { onMounted, ref } from 'vue';

import { getOnlineUserStats } from '#/api/monitor/online-user';
import { $t } from '#/locales';

const loading = ref(true);
const unavailable = ref(false);
const stats = ref<null | OnlineUserApi.Stats>(null);

async function fetchStats() {
  loading.value = true;
  unavailable.value = false;
  try {
    stats.value = await getOnlineUserStats();
  } catch {
    stats.value = null;
    unavailable.value = true;
  } finally {
    loading.value = false;
  }
}

onMounted(fetchStats);
defineExpose({ refresh: fetchStats });
</script>

<template>
  <div
    class="mb-4 rounded-lg border border-border bg-card px-6 py-4"
    :aria-busy="loading"
  >
    <p class="mb-4 text-xs text-muted-foreground">
      {{ $t('page.monitor.onlineUser.snapshotHelp') }}
    </p>
    <div v-if="loading" class="grid grid-cols-1 gap-y-5 sm:grid-cols-2">
      <div v-for="index in 2" :key="index" class="space-y-3 sm:px-6">
        <div
          class="h-3.5 w-20 animate-pulse rounded bg-muted motion-reduce:animate-none"
        ></div>
        <div
          class="h-7 w-16 animate-pulse rounded bg-muted motion-reduce:animate-none"
        ></div>
      </div>
    </div>
    <dl
      v-else
      class="grid grid-cols-1 gap-y-5 sm:grid-cols-2 sm:divide-x sm:divide-border"
    >
      <div class="sm:pr-6">
        <dt class="text-[13px] leading-none text-muted-foreground">
          {{ $t('page.monitor.onlineUser.onlineUserCount') }}
        </dt>
        <dd
          class="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground"
        >
          {{ stats ? stats.onlineUserCount.toLocaleString() : '—' }}
        </dd>
      </div>
      <div class="sm:pl-6">
        <dt class="text-[13px] leading-none text-muted-foreground">
          {{ $t('page.monitor.onlineUser.onlineTerminalCount') }}
        </dt>
        <dd
          class="mt-2.5 font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums text-foreground"
        >
          {{ stats ? stats.onlineTerminalCount.toLocaleString() : '—' }}
        </dd>
      </div>
    </dl>
    <p
      v-if="unavailable"
      class="mt-4 text-xs text-muted-foreground"
      role="status"
    >
      {{ $t('page.monitor.onlineUser.statsUnavailable') }}
    </p>
    <div
      v-else-if="stats && !loading"
      class="mt-4 space-y-1 text-xs text-muted-foreground"
    >
      <p>
        {{ $t('page.monitor.onlineUser.sampledAt') }}:
        <time :datetime="stats.sampledAt">{{
          stats.sampledAt.replace('T', ' ')
        }}</time>
      </p>
    </div>
  </div>
</template>
