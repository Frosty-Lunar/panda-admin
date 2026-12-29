<script lang="ts" setup>
import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';

import {
  PandaTooltip,
  Progress,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@panda-core/shadcn-ui';

import { $t } from '#/locales';

const props = defineProps<{
  stats: CacheMonitorApi.Stats;
}>();

const localStats = computed(() => props.stats.localCacheStats);

const partitions = computed(() => localStats.value?.partitions ?? []);

const redisHitTotal = computed(() =>
  (localStats.value?.redisHitTotal ?? 0).toLocaleString(),
);

const loaderLoadTotal = computed(() =>
  (localStats.value?.loaderLoadTotal ?? 0).toLocaleString(),
);

function formatPercent(rate: number) {
  return `${(rate * 100).toFixed(1)}%`;
}
</script>

<template>
  <div
    class="rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
  >
    <div class="flex items-center gap-2 border-b border-border px-4 py-3">
      <IconifyIcon icon="lucide:gauge" class="text-sm text-emerald-400" />
      <span class="text-sm font-semibold">
        {{ $t('page.monitor.cache.localStatsTitle') }}
      </span>
      <PandaTooltip side="top">
        <template #trigger>
          <IconifyIcon
            icon="lucide:info"
            class="text-xs text-secondary-foreground/50"
          />
        </template>
        {{ $t('page.monitor.cache.localStatsHelp') }}
      </PandaTooltip>
    </div>

    <div class="p-4">
      <div v-if="stats.error" class="text-center text-sm text-red-400">
        {{ stats.error }}
      </div>

      <div v-else-if="!localStats?.localEnabled" class="text-center text-sm">
        {{ $t('page.monitor.cache.localDisabled') }}
      </div>

      <div v-else class="space-y-4">
        <!-- 读路径漏斗：L2 命中 / 回源加载 -->
        <div class="grid grid-cols-2 gap-3 border-b border-border pb-3">
          <div class="flex items-center justify-between">
            <span class="text-xs text-secondary-foreground">
              {{ $t('page.monitor.cache.localRedisHits') }}
            </span>
            <span class="font-mono text-sm font-medium text-foreground">
              {{ redisHitTotal }}
            </span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-xs text-secondary-foreground">
              {{ $t('page.monitor.cache.localLoaderLoads') }}
            </span>
            <span class="font-mono text-sm font-medium text-foreground">
              {{ loaderLoadTotal }}
            </span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <Table class="text-sm">
            <TableHeader>
              <TableRow
                class="border-b border-border text-left text-xs text-secondary-foreground"
              >
                <TableHead class="py-2 pr-3 font-medium">
                  {{ $t('page.monitor.cache.localPartition') }}
                </TableHead>
                <TableHead class="py-2 pr-3 font-medium">
                  {{ $t('page.monitor.cache.localEntries') }}
                </TableHead>
                <TableHead class="py-2 pr-3 font-medium">
                  {{ $t('page.monitor.cache.localL1HitRate') }}
                </TableHead>
                <TableHead class="py-2 pr-3 font-medium">
                  {{ $t('page.monitor.cache.localHitsMisses') }}
                </TableHead>
                <TableHead class="py-2 font-medium">
                  {{ $t('page.monitor.cache.localEvictions') }}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="item in partitions"
                :key="item.cacheName"
                class="border-b border-border/60 last:border-0"
              >
                <TableCell class="py-2 pr-3 font-mono text-xs text-foreground">
                  {{ item.cacheName }}
                </TableCell>
                <TableCell class="py-2 pr-3 font-mono text-xs text-foreground">
                  {{ item.estimatedSize.toLocaleString() }}
                </TableCell>
                <TableCell class="py-2 pr-3">
                  <div class="flex items-center gap-2">
                    <Progress
                      class="h-1 w-16"
                      :model-value="Math.round(item.hitRate * 100)"
                    />
                    <span class="font-mono text-xs">
                      {{ formatPercent(item.hitRate) }}
                    </span>
                  </div>
                </TableCell>
                <TableCell class="py-2 pr-3 font-mono text-xs text-foreground">
                  {{ item.hitCount.toLocaleString() }} /
                  {{ item.missCount.toLocaleString() }}
                </TableCell>
                <TableCell class="py-2 font-mono text-xs text-foreground">
                  {{ item.evictionCount.toLocaleString() }}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  </div>
</template>
