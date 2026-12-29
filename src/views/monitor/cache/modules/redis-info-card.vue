<script lang="ts" setup>
import type { CacheMonitorApi } from '#/api/monitor/cache';

import { IconifyIcon } from '@panda/icons';

import {
  PandaDescriptions,
  PandaDescriptionsItem,
} from '@panda-core/shadcn-ui';

import { StatusBadge } from '#/components/data-table';
import { $t } from '#/locales';
import { skinChartColors } from '#/utils/skin-chart-colors';

defineProps<{
  redisInfo: CacheMonitorApi.RedisInfo;
}>();

const chart = skinChartColors;

function uptimeFormat(seconds?: string) {
  const sec = Number(seconds ?? 0);
  if (sec <= 0) return '-';
  const days = Math.floor(sec / 86_400);
  const hours = Math.floor((sec % 86_400) / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  return parts.join(' ');
}

function roleTone(role?: string) {
  if (role === 'master') return 'warning' as const;
  if (role === 'slave') return 'info' as const;
  return 'muted' as const;
}

function fragmentationColor(value?: string) {
  const ratio = Number(value ?? 0);
  if (ratio > 1.5) return chart.danger;
  if (ratio > 1.2) return chart.warning;
  return chart.success;
}
</script>

<template>
  <div
    class="rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
  >
    <div class="flex items-center gap-2 border-b border-border px-4 py-3">
      <IconifyIcon icon="lucide:server" class="text-sm text-green-400" />
      <span class="text-sm font-semibold">
        {{ $t('page.monitor.cache.redisInfoTitle') }}
      </span>
    </div>

    <div class="p-4">
      <div v-if="redisInfo.error" class="text-center text-sm text-red-400">
        {{ redisInfo.error }}
      </div>

      <PandaDescriptions v-else :column="2" bordered size="small">
        <PandaDescriptionsItem :label="$t('page.monitor.cache.redisVersion')">
          <StatusBadge tone="info">{{ redisInfo.version ?? '-' }}</StatusBadge>
        </PandaDescriptionsItem>
        <PandaDescriptionsItem :label="$t('page.monitor.cache.redisUptime')">
          {{ uptimeFormat(redisInfo.uptime) }}
        </PandaDescriptionsItem>
        <PandaDescriptionsItem :label="$t('page.monitor.cache.redisRole')">
          <StatusBadge :tone="roleTone(redisInfo.role)">
            {{ redisInfo.role ?? '-' }}
          </StatusBadge>
        </PandaDescriptionsItem>
        <PandaDescriptionsItem
          :label="$t('page.monitor.cache.redisArchitecture')"
        >
          {{ redisInfo.architecture ?? '-' }}
        </PandaDescriptionsItem>
        <PandaDescriptionsItem :label="$t('page.monitor.cache.redisProcessId')">
          {{ redisInfo.process_id ?? '-' }}
        </PandaDescriptionsItem>
        <PandaDescriptionsItem :label="$t('page.monitor.cache.redisPort')">
          {{ redisInfo.tcp_port ?? '-' }}
        </PandaDescriptionsItem>
        <PandaDescriptionsItem
          :label="$t('page.monitor.cache.connectedClients')"
        >
          <StatusBadge tone="info">
            {{ Number(redisInfo.connectedClients ?? 0) }}
          </StatusBadge>
        </PandaDescriptionsItem>
        <PandaDescriptionsItem :label="$t('page.monitor.cache.usedMemory')">
          <span class="font-mono text-sm font-medium text-foreground">
            {{ redisInfo.usedMemory ?? '-' }}
          </span>
        </PandaDescriptionsItem>
        <PandaDescriptionsItem
          :label="$t('page.monitor.cache.memFragmentationRatio')"
        >
          <span
            class="font-mono text-sm font-medium"
            :style="{ color: fragmentationColor(redisInfo.memFragmentationRatio) }"
          >
            {{ redisInfo.memFragmentationRatio ?? '-' }}
          </span>
        </PandaDescriptionsItem>
        <PandaDescriptionsItem
          v-if="redisInfo.clusterEnabled !== undefined"
          :label="$t('page.monitor.cache.clusterEnabled')"
        >
          <StatusBadge :tone="redisInfo.clusterEnabled ? 'success' : 'muted'">
            {{ redisInfo.clusterEnabled ? 'Yes' : 'No' }}
          </StatusBadge>
        </PandaDescriptionsItem>
        <PandaDescriptionsItem
          v-if="redisInfo.role === 'master'"
          :label="$t('page.monitor.cache.connectedSlaves')"
        >
          {{ redisInfo.connectedSlaves ?? '0' }}
        </PandaDescriptionsItem>
        <PandaDescriptionsItem
          v-if="redisInfo.role === 'slave'"
          :label="$t('page.monitor.cache.masterLink')"
        >
          {{ redisInfo.masterHost ?? '-' }}:{{ redisInfo.masterPort ?? '-' }}
          <span
            class="ml-2 inline-block size-1.5 rounded-full align-middle"
            :class="
              redisInfo.masterLinkStatus === 'ok'
                ? 'bg-emerald-500'
                : 'bg-red-500'
            "
          ></span>
        </PandaDescriptionsItem>
      </PandaDescriptions>
    </div>
  </div>
</template>
