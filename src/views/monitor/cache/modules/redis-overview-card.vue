<script lang="ts" setup>
import type { CacheMonitorApi } from '#/api/monitor/cache';

import { IconifyIcon } from '@panda/icons';

import { PandaTooltip } from '@panda-core/shadcn-ui';

import { StatusBadge } from '#/components/data-table';
import { $t } from '#/locales';

defineProps<{
  overview: CacheMonitorApi.Overview;
}>();
</script>

<template>
  <div
    class="rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
  >
    <div class="flex items-center gap-2 border-b border-border px-4 py-3">
      <IconifyIcon icon="lucide:database" class="text-sm text-cyan-400" />
      <span class="text-sm font-semibold">
        {{ $t('page.monitor.cache.redisTitle') }}
      </span>
    </div>

    <div class="p-4">
      <div v-if="overview.error" class="text-center text-sm text-red-400">
        {{ overview.error }}
      </div>

      <div v-else class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs text-secondary-foreground">
            {{ $t('page.monitor.cache.connectionStatus') }}
          </span>
          <StatusBadge :tone="overview.redisConnected ? 'success' : 'danger'">
            {{
              overview.redisConnected
                ? $t('page.monitor.cache.connected')
                : $t('page.monitor.cache.disconnected')
            }}
          </StatusBadge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-xs text-secondary-foreground">
            {{ $t('page.monitor.cache.sampledKeys') }}
          </span>
          <PandaTooltip side="top">
            <template #trigger>
              <span
                class="cursor-help font-mono text-sm font-medium text-foreground"
              >
                {{ overview.sampledKeyCount?.toLocaleString() ?? 0 }}
              </span>
            </template>
            {{ overview.keyPrefix }}
          </PandaTooltip>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-xs text-secondary-foreground">
            {{ $t('page.monitor.cache.provider') }}
          </span>
          <span class="text-xs text-foreground">
            {{ overview.cacheProvider ?? '-' }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
