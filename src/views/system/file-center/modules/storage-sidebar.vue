<script lang="ts" setup>
import type { FileTypeFilter } from '../composables/use-file-center';

import type { SystemFileCenterApi } from '#/api/system/file-center';

import { computed } from 'vue';

import { IconifyIcon } from '@panda/icons';

import { Skeleton, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@panda-core/shadcn-ui';

import { $t } from '#/locales';

import { formatBytes } from '../format';

const props = defineProps<{
  directories: SystemFileCenterApi.Directory[];
  fileType: FileTypeFilter;
  loading: boolean;
  objects: SystemFileCenterApi.ObjectItem[];
  selectedStorageId?: SystemFileCenterApi.Id;
  storages: SystemFileCenterApi.Storage[];
}>();

const emit = defineEmits<{
  select: [storageId: SystemFileCenterApi.Id];
  typeChange: [value: FileTypeFilter];
}>();

const typeNavigation = [
  { icon: 'lucide:files', value: 'ALL' },
  { icon: 'lucide:folder', value: 'DIRECTORY' },
  { icon: 'lucide:image', value: 'IMAGE' },
  { icon: 'lucide:file-text', value: 'DOCUMENT' },
  { icon: 'lucide:sheet', value: 'SHEET' },
  { icon: 'lucide:presentation', value: 'SLIDE' },
  { icon: 'lucide:file-code-2', value: 'TEXT' },
  { icon: 'lucide:audio-lines', value: 'AUDIO' },
  { icon: 'lucide:video', value: 'VIDEO' },
  { icon: 'lucide:file-question', value: 'OTHER' },
] as const satisfies ReadonlyArray<{
  icon: string;
  value: FileTypeFilter;
}>;

/** 类型计数：目录 + 已加载对象，口径与列表筛选一致 */
const typeCounts = computed<Record<FileTypeFilter, number>>(() => {
  const counts: Record<FileTypeFilter, number> = {
    ALL: 0,
    AUDIO: 0,
    DIRECTORY: 0,
    DOCUMENT: 0,
    IMAGE: 0,
    OTHER: 0,
    SHEET: 0,
    SLIDE: 0,
    TEXT: 0,
    VIDEO: 0,
  };
  counts.ALL = props.objects.length + props.directories.length;
  counts.DIRECTORY = props.directories.length;
  for (const object of props.objects) {
    switch (object.previewCategory) {
      case 'AUDIO': {
        counts.AUDIO += 1;
        break;
      }
      case 'IMAGE': {
        counts.IMAGE += 1;
        break;
      }
      case 'SHEET': {
        counts.SHEET += 1;
        break;
      }
      case 'SLIDE': {
        counts.SLIDE += 1;
        break;
      }
      case 'TEXT': {
        counts.TEXT += 1;
        break;
      }
      case 'VIDEO': {
        counts.VIDEO += 1;
        break;
      }
      case 'PDF':
      case 'WORD': {
        counts.DOCUMENT += 1;
        break;
      }
      default: {
        counts.OTHER += 1;
      }
    }
  }
  return counts;
});

/** 分类占用配色：与文件类型导航同一套低饱和语义色 */
const USAGE_GROUPS = [
  { color: '#3E8C5A', key: 'IMAGE' },
  { color: '#B0483F', key: 'DOCUMENT' },
  { color: '#3E7A8C', key: 'SHEET' },
  { color: '#B7791F', key: 'SLIDE' },
  { color: '#6B7280', key: 'TEXT' },
  { color: '#7A5AA8', key: 'AUDIO' },
  { color: '#3E6C8C', key: 'VIDEO' },
  { color: '#9CA3AF', key: 'OTHER' },
] as const satisfies ReadonlyArray<{ color: string; key: FileTypeFilter }>;

const usageTotal = computed(() =>
  props.objects.reduce((sum, object) => sum + objectSize(object), 0),
);

/** 各分类占用：只列非零项，按体积降序，最大值优先被看见 */
function usageGroupKey(category: SystemFileCenterApi.PreviewCategory) {
  if (category === 'PDF' || category === 'WORD') return 'DOCUMENT';
  if (category === 'UNSUPPORTED') return 'OTHER';
  return category;
}

const usageRows = computed(() => {
  const sizes: Record<string, number> = {};
  for (const object of props.objects) {
    const key = usageGroupKey(object.previewCategory);
    sizes[key] = (sizes[key] ?? 0) + objectSize(object);
  }
  return USAGE_GROUPS.map((group) => ({
    color: group.color,
    label: $t(`page.system.fileCenter.fileTypes.${group.key}`),
    percent:
      usageTotal.value > 0
        ? Math.round(((sizes[group.key] ?? 0) / usageTotal.value) * 100)
        : 0,
    size: sizes[group.key] ?? 0,
  }))
    .filter((row) => row.size > 0)
    .toSorted((left, right) => right.size - left.size);
});

/** 后端可能把 size（Long）序列化为字符串，统一按数值参与统计 */
function objectSize(object: SystemFileCenterApi.ObjectItem) {
  const size = Number(object.size);
  return Number.isFinite(size) ? size : 0;
}

function isSelected(storage: SystemFileCenterApi.Storage) {
  return String(storage.id) === String(props.selectedStorageId);
}

function typeLabel(value: FileTypeFilter) {
  return $t(`page.system.fileCenter.fileTypes.${value}`);
}
</script>

<template>
  <div class="storage-sidebar min-w-0">
    <!-- 文件类型：带计数，口径与列表筛选一致 -->
    <section class="rail-section">
      <header class="rail-section-head">
        <h2>{{ $t('page.system.fileCenter.fileTypeNavigation') }}</h2>
      </header>
      <nav
        class="type-list"
        :aria-label="$t('page.system.fileCenter.fileTypeNavigation')"
      >
        <button
          v-for="item in typeNavigation"
          :key="item.value"
          type="button"
          class="type-item"
          :class="item.value === fileType ? 'is-active' : ''"
          :aria-pressed="item.value === fileType"
          @click="emit('typeChange', item.value)"
        >
          <IconifyIcon :icon="item.icon" class="type-item-icon" />
          <span class="type-item-label">{{ typeLabel(item.value) }}</span>
          <span class="type-item-count">{{ typeCounts[item.value] }}</span>
        </button>
      </nav>
    </section>

    <!-- 存储：竖排列表，替代下拉，选中即切换浏览 -->
    <section class="rail-section">
      <header class="rail-section-head">
        <h2>{{ $t('page.system.fileCenter.storageNavigation') }}</h2>
        <TooltipProvider :delay-duration="200">
          <Tooltip>
            <TooltipTrigger as-child>
              <button
                type="button"
                class="help-button"
                :aria-label="
                  $t('page.system.fileCenter.storageNavigationDescription')
                "
              >
                <IconifyIcon icon="lucide:circle-help" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" class="max-w-64">
              {{ $t('page.system.fileCenter.storageNavigationDescription') }}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <span class="rail-count">{{ storages.length }}</span>
      </header>

      <div v-if="loading" class="flex flex-col gap-1.5 px-0.5">
        <Skeleton class="h-9 w-full" />
        <Skeleton class="h-9 w-full" />
      </div>
      <ul v-else class="storage-list">
        <li v-for="storage in storages" :key="storage.id">
          <button
            type="button"
            class="storage-item"
            :class="isSelected(storage) ? 'is-active' : ''"
            :aria-pressed="isSelected(storage)"
            @click="emit('select', storage.id)"
          >
            <IconifyIcon
              :icon="storage.active ? 'lucide:database-zap' : 'lucide:database'"
              class="storage-item-icon"
            />
            <span class="storage-item-main">
              <span class="storage-item-name">{{ storage.name }}</span>
              <span class="storage-item-meta">
                {{ storage.storageType || '-' }}
                <template v-if="storage.active">
                  · {{ $t('page.system.fileCenter.activeStorage') }}
                </template>
              </span>
            </span>
            <TooltipProvider v-if="!storage.capabilities.browse" :delay-duration="200">
              <Tooltip>
                <TooltipTrigger as-child>
                  <span
                    class="storage-item-lock"
                    :aria-label="$t('page.system.fileCenter.browseUnavailable')"
                  >
                    <IconifyIcon icon="lucide:lock" />
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right" class="max-w-64">
                  {{
                    storage.capabilities.disabledReason ||
                    $t('page.system.fileCenter.browseUnavailable')
                  }}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </button>
        </li>
      </ul>
    </section>

    <!-- 文件总占用：按已加载对象的分组统计 -->
    <section class="rail-section rail-usage">
      <header class="rail-section-head">
        <h2>{{ $t('page.system.fileCenter.storageUsage') }}</h2>
      </header>
      <p class="usage-total">
        {{ formatBytes(usageTotal) }}
        <span class="usage-total-count">
          {{
            $t('page.system.fileCenter.fileCount', { count: objects.length })
          }}
        </span>
      </p>
      <div v-if="usageRows.length" class="usage-list">
        <div v-for="row in usageRows" :key="row.label" class="usage-row">
          <span class="usage-row-label">{{ row.label }}</span>
          <span class="usage-track" aria-hidden="true">
            <span
              class="usage-fill"
              :style="{ background: row.color, width: `${row.percent}%` }"
            ></span>
          </span>
          <span class="usage-row-value">
            {{ formatBytes(row.size) }}
            <em>{{ row.percent }}%</em>
          </span>
        </div>
      </div>
      <p v-else class="usage-hint">
        {{ $t('page.system.fileCenter.storageUsageEmpty') }}
      </p>
      <p class="usage-hint">
        {{ $t('page.system.fileCenter.storageUsageHint') }}
      </p>
    </section>
  </div>
</template>

<style scoped>
.storage-sidebar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.storage-sidebar h2,
.storage-sidebar p {
  margin: 0;
}

/* ── 分区骨架 ── */
.rail-section {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
}

.rail-section + .rail-section {
  padding-top: 0.875rem;
  border-top: 1px solid hsl(var(--border) / 55%);
}

.rail-section-head {
  display: flex;
  gap: 0.25rem;
  align-items: center;
  padding: 0 0.125rem;
}

.rail-section-head h2 {
  font-size: 0.6875rem;
  font-weight: 600;
  color: hsl(var(--muted-foreground) / 85%);
  letter-spacing: 0.06em;
}

.rail-count {
  margin-left: auto;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.625rem;
  color: hsl(var(--muted-foreground) / 70%);
}

.help-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.125rem;
  height: 1.125rem;
  padding: 0;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground) / 70%);
  cursor: help;
  background: transparent;
  border: 0;
  border-radius: 0.25rem;
}

.help-button:hover {
  color: hsl(var(--primary));
}

.help-button:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 1px;
}

/* ── 文件类型导航 ── */
.type-list {
  display: grid;
  gap: 1px;
}

.type-item {
  position: relative;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  width: 100%;
  height: 1.75rem;
  padding: 0 0.5rem;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 5px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.type-item:hover {
  color: hsl(var(--foreground));
  background: hsl(var(--accent) / 55%);
}

.type-item:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
  outline-offset: -2px;
}

.type-item.is-active {
  font-weight: 500;
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 8%);
}

.type-item.is-active::before {
  position: absolute;
  top: 0.375rem;
  bottom: 0.375rem;
  left: 0;
  width: 2px;
  content: '';
  background: hsl(var(--primary));
  border-radius: 999px;
}

.type-item-icon {
  flex: none;
  font-size: 0.8125rem;
}

.type-item-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.type-item-count {
  flex: none;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--muted-foreground) / 65%);
}

.type-item.is-active .type-item-count {
  color: hsl(var(--primary) / 80%);
}

/* ── 存储列表 ── */
.storage-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 0;
  margin: 0;
  list-style: none;
}

.storage-item {
  position: relative;
  display: flex;
  gap: 0.5rem;
  align-items: center;
  width: 100%;
  padding: 0.375rem 0.5rem;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 5px;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.storage-item:hover {
  background: hsl(var(--accent) / 55%);
}

.storage-item:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
  outline-offset: -2px;
}

.storage-item.is-active {
  background: hsl(var(--primary) / 8%);
}

.storage-item.is-active::before {
  position: absolute;
  top: 0.375rem;
  bottom: 0.375rem;
  left: 0;
  width: 2px;
  content: '';
  background: hsl(var(--primary));
  border-radius: 999px;
}

.storage-item-icon {
  flex: none;
  font-size: 0.875rem;
  color: hsl(var(--muted-foreground));
}

.storage-item.is-active .storage-item-icon {
  color: hsl(var(--primary));
}

.storage-item-main {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
}

.storage-item-name {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.75rem;
  font-weight: 500;
  color: hsl(var(--foreground) / 85%);
  white-space: nowrap;
}

.storage-item.is-active .storage-item-name {
  color: hsl(var(--primary));
}

.storage-item-meta {
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 0.625rem;
  color: hsl(var(--muted-foreground) / 70%);
  white-space: nowrap;
}

.storage-item-lock {
  display: inline-flex;
  flex: none;
  align-items: center;
  font-size: 0.6875rem;
  color: hsl(var(--muted-foreground) / 60%);
}

/* ── 文件总占用 ── */
.usage-total {
  padding: 0 0.5rem;
  font-size: 1.0625rem;
  font-weight: 650;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--foreground));
  letter-spacing: -0.01em;
}

.usage-total-count {
  margin-left: 0.375rem;
  font-size: 0.6875rem;
  font-weight: 400;
  color: hsl(var(--muted-foreground) / 75%);
}

.usage-list {
  display: flex;
  flex-direction: column;
  gap: 0.3125rem;
  padding: 0.125rem 0.5rem 0;
}

.usage-row {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  font-size: 0.6875rem;
}

.usage-row-label {
  flex: none;
  width: 2.25rem;
  color: hsl(var(--muted-foreground));
}

.usage-track {
  position: relative;
  flex: 1 1 auto;
  height: 3px;
  overflow: hidden;
  background: hsl(var(--border) / 60%);
  border-radius: 999px;
}

.usage-fill {
  position: absolute;
  inset: 0 auto 0 0;
  min-width: 2px;
  border-radius: 999px;
}

.usage-row-value {
  flex: none;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.625rem;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--muted-foreground) / 80%);
  text-align: right;
}

.usage-row-value em {
  margin-left: 0.25rem;
  font-style: normal;
  color: hsl(var(--muted-foreground) / 55%);
}

.usage-hint {
  padding: 0 0.5rem;
  font-size: 0.625rem;
  line-height: 1.5;
  color: hsl(var(--muted-foreground) / 60%);
}

@media (prefers-reduced-motion: reduce) {
  .type-item,
  .storage-item {
    transition: none;
  }
}
</style>
