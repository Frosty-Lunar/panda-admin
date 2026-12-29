<script lang="ts" setup>
import type { CacheMonitorApi } from '#/api/monitor/cache';

import { computed, ref, watch } from 'vue';

import { IconifyIcon, LoaderCircle, X } from '@panda/icons';

import {
  Checkbox,
  Input,
  PandaButton,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@panda-core/shadcn-ui';

import { StatusBadge } from '#/components/data-table';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';

const props = defineProps<{
  clearing: boolean;
  clearingPattern: boolean;
  deletingKeys: boolean;
  keyDetail: CacheMonitorApi.KeyDetail;
  keyDetailLoading: boolean;
  keySearch: CacheMonitorApi.KeySearchResult;
  keySearchLoading: boolean;
  searchPattern: string;
}>();

const emit = defineEmits<{
  clearKey: [keyName: string];
  clearPattern: [pattern: string];
  deleteKeys: [keys: string[]];
  detail: [keyName: string];
  search: [pattern: string];
  'update:searchPattern': [value: string];
}>();

const showDetail = defineModel<boolean>('showDetail', { default: false });

const selectedKeys = ref<Set<string>>(new Set());
const selectAll = ref(false);
const indeterminate = ref(false);

// 搜索结果变化时清空选中
watch(
  () => props.keySearch.keys,
  () => {
    selectedKeys.value = new Set();
    selectAll.value = false;
    indeterminate.value = false;
  },
);

const hasSelected = computed(() => selectedKeys.value.size > 0);

function handleSearch() {
  emit('search', props.searchPattern);
}

function handleDetail(keyName: string) {
  emit('detail', keyName);
  showDetail.value = true;
}

function toggleSelectAll(checked: boolean) {
  selectedKeys.value = checked ? new Set(props.keySearch.keys) : new Set();
  selectAll.value = checked;
  indeterminate.value = false;
}

function toggleSelectKey(key: string, checked: boolean) {
  const newSet = new Set(selectedKeys.value);
  if (checked) {
    newSet.add(key);
  } else {
    newSet.delete(key);
  }
  selectedKeys.value = newSet;
  const total = props.keySearch.keys?.length ?? 0;
  selectAll.value = newSet.size === total && total > 0;
  indeterminate.value = newSet.size > 0 && newSet.size < total;
}

function handleDeleteSelected() {
  const keys = [...selectedKeys.value];
  if (keys.length === 0) return;
  emit('deleteKeys', keys);
  selectedKeys.value = new Set();
  selectAll.value = false;
  indeterminate.value = false;
}

async function handleClearPattern() {
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.cache.confirmClearAll', {
      pattern: props.searchPattern,
    }),
  });
  if (confirmed) emit('clearPattern', props.searchPattern);
}

async function handleClearKey(keyName: string) {
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.cache.clearKeyConfirm'),
  });
  if (confirmed) emit('clearKey', keyName);
}

async function handleDeleteSelectedConfirm() {
  const confirmed = await confirm({
    danger: true,
    title: $t('page.monitor.cache.confirmClearSelected', {
      count: selectedKeys.value.size,
    }),
  });
  if (confirmed) handleDeleteSelected();
}

function formatTtl(ttl?: number) {
  if (ttl === undefined) return '-';
  if (ttl === -1) return $t('page.monitor.cache.ttlNever');
  if (ttl === -2) return $t('page.monitor.cache.ttlExpired');
  if (ttl < 60) return `${ttl}s`;
  if (ttl < 3600) return `${Math.floor(ttl / 60)}m`;
  return `${Math.floor(ttl / 3600)}h`;
}

const ttlTone = computed(() => {
  if (props.keyDetail.ttl === -1) return 'success' as const;
  if (props.keyDetail.ttl === -2) return 'danger' as const;
  if (props.keyDetail.ttl && props.keyDetail.ttl < 300) return 'warning' as const;
  return 'success' as const;
});
</script>

<template>
  <div
    class="rounded-xl border border-border bg-card transition-shadow hover:shadow-md"
  >
    <div class="flex items-center gap-2 border-b border-border px-4 py-3">
      <IconifyIcon icon="lucide:search" class="text-sm text-amber-400" />
      <span class="text-sm font-semibold">
        {{ $t('page.monitor.cache.keySearchTitle') }}
      </span>
    </div>

    <div class="p-4">
      <!-- 搜索输入 -->
      <div class="mb-4 flex gap-2">
        <div class="relative flex-1">
          <Input
            :model-value="searchPattern"
            :placeholder="$t('page.monitor.cache.searchPlaceholder')"
            class="pr-8"
            @update:model-value="
              (value) => emit('update:searchPattern', String(value ?? ''))
            "
            @keydown.enter="handleSearch"
          />
          <!-- 对应原 antd Input 的 allow-clear -->
          <button
            v-if="searchPattern"
            aria-label="Clear"
            class="text-muted-foreground hover:text-foreground absolute inset-y-0 right-0 flex w-8 items-center justify-center"
            type="button"
            @click="emit('update:searchPattern', '')"
          >
            <X class="size-3.5" />
          </button>
        </div>
        <PandaButton :loading="keySearchLoading" @click="handleSearch">
          {{ $t('page.monitor.cache.search') }}
        </PandaButton>
        <PandaButton
          v-if="searchPattern"
          variant="destructive"
          :loading="clearingPattern"
          @click="handleClearPattern"
        >
          {{ $t('page.monitor.cache.clearAllBtn') }}
        </PandaButton>
      </div>

      <!-- 搜索结果 -->
      <div v-if="keySearch.error" class="text-center text-sm text-red-400">
        {{ keySearch.error }}
      </div>

      <div v-else>
        <div class="mb-2 flex items-center justify-between text-xs">
          <span class="text-secondary-foreground">
            {{ $t('page.monitor.cache.pattern') }}:
            {{ keySearch.pattern ?? '-' }}
          </span>
          <StatusBadge tone="muted">
            {{
              $t('page.monitor.cache.keySampleCount', {
                sampled: keySearch.sampledKeyCount ?? 0,
                count: keySearch.keys?.length ?? 0,
              })
            }}
          </StatusBadge>
        </div>

        <div class="relative">
          <div
            v-if="keySearchLoading"
            class="absolute inset-0 z-10 flex items-start justify-center bg-background/40 pt-8"
          >
            <LoaderCircle class="size-5 animate-spin text-muted-foreground" />
          </div>
          <div
            :class="
              keySearchLoading
                ? 'pointer-events-none opacity-40 select-none'
                : undefined
            "
          >
            <div v-if="keySearch.keys?.length" class="space-y-1">
              <!-- 全选栏 -->
              <div
                class="flex items-center gap-2 rounded-lg border border-border bg-background/30 px-2 py-1.5"
              >
                <Checkbox
                  :model-value="indeterminate ? 'indeterminate' : selectAll"
                  @update:model-value="
                    (value) => toggleSelectAll(value === true)
                  "
                />
                <span class="text-xs text-secondary-foreground">
                  {{ $t('page.monitor.cache.selectAll') }}
                </span>
              </div>

              <!-- 键列表 -->
              <div class="max-h-[240px] space-y-1 overflow-y-auto">
                <div
                  v-for="key in keySearch.keys"
                  :key="key"
                  class="flex items-center gap-2 rounded-lg border border-border px-2 py-1 hover:bg-background/50"
                >
                  <Checkbox
                    :model-value="selectedKeys.has(key)"
                    @update:model-value="
                      (value) => toggleSelectKey(key, value === true)
                    "
                  />
                  <span
                    class="max-w-[55%] cursor-pointer truncate font-mono text-xs text-foreground"
                    @click="handleDetail(key)"
                  >
                    {{ key }}
                  </span>
                  <div class="ml-auto flex gap-1">
                    <PandaButton
                      size="xs"
                      variant="link"
                      @click="handleDetail(key)"
                    >
                      {{ $t('page.monitor.cache.detail') }}
                    </PandaButton>
                    <PandaButton
                      size="xs"
                      variant="link"
                      class="text-destructive"
                      :loading="clearing"
                      @click="handleClearKey(key)"
                    >
                      {{ $t('page.monitor.cache.delete') }}
                    </PandaButton>
                  </div>
                </div>
              </div>

              <!-- 批量操作栏 -->
              <div
                v-if="hasSelected"
                class="flex items-center justify-between rounded-lg border border-border bg-background/30 px-3 py-2"
              >
                <span class="text-xs text-secondary-foreground">
                  {{
                    $t('page.monitor.cache.selectedCount', {
                      count: selectedKeys.size,
                    })
                  }}
                </span>
                <PandaButton
                  size="xs"
                  variant="destructive"
                  :loading="deletingKeys"
                  @click="handleDeleteSelectedConfirm"
                >
                  {{ $t('page.monitor.cache.clearSelected') }}
                </PandaButton>
              </div>
            </div>
            <div
              v-else
              class="flex h-32 items-center justify-center text-sm text-muted-foreground"
            >
              {{ $t('page.monitor.cache.noKeys') }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 键详情抽屉 -->
    <Sheet v-model:open="showDetail">
      <SheetContent side="right" class="w-[min(600px,100vw)] sm:max-w-none">
        <SheetHeader>
          <SheetTitle>{{ $t('page.monitor.cache.keyDetailTitle') }}</SheetTitle>
          <SheetDescription class="sr-only">
            {{ $t('page.monitor.cache.keyDetailTitle') }}
          </SheetDescription>
        </SheetHeader>

        <div class="relative flex-1 overflow-y-auto px-4 pb-4">
          <div
            v-if="keyDetailLoading"
            class="absolute inset-x-0 top-8 z-10 flex justify-center"
          >
            <LoaderCircle class="size-5 animate-spin text-muted-foreground" />
          </div>
          <div
            :class="
              keyDetailLoading
                ? 'pointer-events-none opacity-40 select-none'
                : undefined
            "
          >
            <div v-if="keyDetail.error" class="text-center text-red-400">
              {{ keyDetail.error }}
            </div>
            <div v-else class="space-y-3">
              <div class="flex flex-col gap-1">
                <span class="text-sm text-secondary-foreground">
                  {{ $t('page.monitor.cache.keyName') }}
                </span>
                <span class="font-mono text-xs break-all text-foreground">
                  {{ keyDetail.key ?? '-' }}
                </span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sm text-secondary-foreground">
                  {{ $t('page.monitor.cache.keyType') }}
                </span>
                <StatusBadge tone="muted">{{ keyDetail.type ?? '-' }}</StatusBadge>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-sm text-secondary-foreground">
                  {{ $t('page.monitor.cache.keyTtl') }}
                </span>
                <StatusBadge :tone="ttlTone">
                  {{ formatTtl(keyDetail.ttl) }}
                </StatusBadge>
              </div>
              <div
                v-if="keyDetail.memoryUsage"
                class="flex items-center justify-between"
              >
                <span class="text-sm text-secondary-foreground">
                  {{ $t('page.monitor.cache.keyMemory') }}
                </span>
                <span class="text-sm text-foreground">
                  {{ keyDetail.memoryUsage }} bytes
                </span>
              </div>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  </div>
</template>
