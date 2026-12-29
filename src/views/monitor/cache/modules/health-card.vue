<script lang="ts" setup>
import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed } from 'vue';

import { Eraser, IconifyIcon, RefreshCw } from '@panda/icons';

import { PandaButton, PandaTooltip, Switch } from '@panda-core/shadcn-ui';

import { StatusBadge } from '#/components/data-table';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';

const props = defineProps<{
  autoRefresh: boolean;
  clearing: boolean;
  clearingAll: boolean;
  health: CacheMonitorApi.Health;
  stats: CacheMonitorApi.Stats;
}>();

const emit = defineEmits<{
  clearAll: [];
  clearCache: [cacheName: string];
  refresh: [];
  'update:autoRefresh': [value: boolean];
}>();

function statusText(status?: string) {
  if (status === 'UP') return $t('page.monitor.cache.statusUp');
  if (status === 'DOWN') return $t('page.monitor.cache.statusDown');
  return '-';
}

const cacheList = computed(() => props.stats.businessStats ?? []);

const healthUp = computed(() => props.health.status === 'UP');

async function handleClearAll() {
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.cache.clearAllConfirm'),
  });
  if (confirmed) emit('clearAll');
}

async function handleClearCache(cacheName: string) {
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.cache.clearConfirm', { name: cacheName }),
  });
  if (confirmed) emit('clearCache', cacheName);
}
</script>

<template>
  <div
    class="rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
  >
    <div
      class="flex items-center justify-between gap-3 border-b border-border px-4 py-3"
    >
      <div class="flex items-center gap-2">
        <IconifyIcon icon="lucide:heart-pulse" class="text-sm text-red-400" />
        <span class="text-sm font-semibold">
          {{ $t('page.monitor.cache.healthTitle') }}
        </span>
      </div>

      <div class="flex items-center gap-2">
        <span class="text-xs text-secondary-foreground">
          {{ $t('page.monitor.cache.autoRefresh') }}
        </span>
        <Switch
          :model-value="autoRefresh"
          @update:model-value="
            (value: boolean) => emit('update:autoRefresh', value === true)
          "
        />
        <PandaTooltip side="bottom">
          <template #trigger>
            <PandaButton
              size="icon-sm"
              variant="outline"
              @click="emit('refresh')"
            >
              <RefreshCw class="size-4" />
            </PandaButton>
          </template>
          {{ $t('page.monitor.cache.refresh') }}
        </PandaTooltip>
      </div>
    </div>

    <div class="p-4">
      <div v-if="health.error" class="text-center text-sm text-red-400">
        {{ health.error }}
      </div>

      <div v-else class="space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs text-secondary-foreground">
            {{ $t('page.monitor.cache.healthStatus') }}
          </span>
          <span class="inline-flex items-center gap-2 text-xs text-foreground">
            <span
              class="size-1.5 rounded-full"
              :class="healthUp ? 'bg-emerald-500' : 'bg-red-500'"
            ></span>
            {{ statusText(health.status) }}
          </span>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-xs text-secondary-foreground">
            {{ $t('page.monitor.cache.redisConnection') }}
          </span>
          <StatusBadge :tone="health.redisConnected ? 'success' : 'danger'">
            {{
              health.redisConnected
                ? $t('page.monitor.cache.connected')
                : $t('page.monitor.cache.disconnected')
            }}
          </StatusBadge>
        </div>

        <div class="flex items-center justify-between">
          <span class="text-xs text-secondary-foreground">
            {{ $t('page.monitor.cache.message') }}
          </span>
          <span class="text-xs text-foreground">{{ health.message ?? '-' }}</span>
        </div>

        <!-- 缓存操作区 -->
        <div class="mt-4 border-t border-border pt-3">
          <div class="mb-2 flex items-center justify-between">
            <span class="text-xs font-medium text-secondary-foreground">
              {{ $t('page.monitor.cache.clearOperations') }}
            </span>
            <PandaButton
              size="sm"
              variant="destructive"
              :loading="clearingAll"
              :disabled="!health.redisConnected"
              @click="handleClearAll"
            >
              {{ $t('page.monitor.cache.clearAll') }}
            </PandaButton>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div
              v-for="cache in cacheList"
              :key="cache.key"
              class="flex items-center justify-between rounded-lg border border-border bg-background/50 p-2"
            >
              <div class="flex items-center gap-2">
                <span class="text-xs text-foreground">
                  {{ $t(cache.labelKey) }}
                </span>
                <StatusBadge tone="muted">{{ cache.count }}</StatusBadge>
              </div>
              <PandaButton
                size="icon-xs"
                variant="ghost"
                :loading="clearing"
                @click="handleClearCache(cache.key)"
              >
                <Eraser class="size-3" />
              </PandaButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
