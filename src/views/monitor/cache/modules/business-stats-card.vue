<script lang="ts" setup>
import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';

import { PandaTooltip } from '@panda-core/shadcn-ui';

import { $t } from '#/locales';

const props = defineProps<{
  stats: CacheMonitorApi.Stats;
}>();

const businessStats = computed(() => props.stats.businessStats ?? []);

const totalBusiness = computed(() =>
  businessStats.value.reduce((sum, item) => sum + (item.count ?? 0), 0),
);

function getBarColor(index: number, total: number) {
  return `hsl(${(index * 360) / total}, 70%, 55%)`;
}

function getBarWidth(count?: number) {
  if (totalBusiness.value <= 0) return 0;
  return Math.round(((count ?? 0) / totalBusiness.value) * 100);
}
</script>

<template>
  <div
    class="rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
  >
    <div class="flex items-center gap-2 border-b border-border px-4 py-3">
      <IconifyIcon icon="lucide:boxes" class="text-sm text-amber-400" />
      <span class="text-sm font-semibold">
        {{ $t('page.monitor.cache.businessStatsTitle') }}
      </span>
      <PandaTooltip side="top">
        <template #trigger>
          <IconifyIcon
            icon="lucide:info"
            class="text-xs text-secondary-foreground/50"
          />
        </template>
        {{ $t('page.monitor.cache.businessStatsHelp') }}
      </PandaTooltip>
    </div>

    <div class="p-4">
      <div v-if="stats.error" class="text-center text-sm text-red-400">
        {{ stats.error }}
      </div>

      <div v-else class="space-y-3">
        <!-- 总体统计 -->
        <div
          class="mb-4 flex items-center justify-between border-b border-border pb-3"
        >
          <span class="text-xs text-secondary-foreground">
            {{ $t('page.monitor.cache.sampledPandaKeys') }}
          </span>
          <span class="font-mono text-sm font-medium text-foreground">
            {{ stats.sampledPandaKeyCount?.toLocaleString() ?? 0 }}
          </span>
        </div>

        <!-- 各业务缓存条形进度 -->
        <div class="space-y-2">
          <div
            v-for="(item, index) in businessStats"
            :key="item.key"
            class="flex items-center gap-3"
          >
            <span class="min-w-[60px] text-xs text-secondary-foreground">
              {{ $t(item.labelKey) }}
            </span>
            <div
              class="h-1 flex-1 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              :aria-valuenow="getBarWidth(item.count)"
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <div
                class="h-full rounded-full"
                :style="{
                  backgroundColor: getBarColor(index, businessStats.length),
                  width: `${getBarWidth(item.count)}%`,
                }"
              ></div>
            </div>
            <span
              class="min-w-[40px] text-right font-mono text-xs text-foreground"
            >
              {{ (item.count ?? 0).toLocaleString() }}
            </span>
          </div>
        </div>

        <!-- 其他缓存 -->
        <div
          v-if="stats.sampledOtherKeyCount && stats.sampledOtherKeyCount > 0"
          class="mt-3 flex items-center justify-between border-t border-border pt-3 text-xs"
        >
          <span class="text-secondary-foreground/70">
            {{ $t('page.monitor.cache.sampledOtherKeys') }}
          </span>
          <span class="font-mono text-secondary-foreground">
            {{ stats.sampledOtherKeyCount.toLocaleString() }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
