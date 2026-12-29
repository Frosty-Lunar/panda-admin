<script lang="ts" setup>
import type {
  FileCenterBreadcrumb,
  FileTypeFilter,
} from '../composables/use-file-center';

import type { SystemFileCenterApi } from '#/api/system/file-center';
import type { AppColumnDef } from '#/components/data-table';

import { computed, h, ref, watch } from 'vue';

import { IconifyIcon } from '@panda/icons';

import { Download, Eye, Plus, RefreshCw, Search } from '@panda-core/icons';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
  Button,
  Input,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from '@panda-core/shadcn-ui';

import {
  DataTableBody,
  DataTablePagination,
  DataTableRoot,
  DataTableRowActions,
  useDataTable,
} from '#/components/data-table';
import { $t } from '#/locales';

import { formatBytes } from '../format';

type BrowserRow =
  | { id: string; kind: 'directory'; value: SystemFileCenterApi.Directory }
  | { id: string; kind: 'object'; value: SystemFileCenterApi.ObjectItem };

const props = defineProps<{
  breadcrumbs: FileCenterBreadcrumb[];
  canDownload: boolean;
  canLoadMore: boolean;
  canPreview: boolean;
  directories: SystemFileCenterApi.Directory[];
  error: null | string;
  fileType: FileTypeFilter;
  loading: boolean;
  loadingMore: boolean;
  namePrefix: string;
  objects: SystemFileCenterApi.ObjectItem[];
  storageId?: SystemFileCenterApi.Id;
}>();

const emit = defineEmits<{
  directory: [prefix: string];
  download: [object: SystemFileCenterApi.ObjectItem];
  loadMore: [];
  preview: [object: SystemFileCenterApi.ObjectItem];
  refresh: [];
  search: [value: string];
}>();

const PAGE_SIZE_OPTIONS = [20, 50, 100];

const searchValue = ref(props.namePrefix);
const storageClass = ref<string>();

watch(
  () => props.namePrefix,
  (value) => (searchValue.value = value),
);
watch(
  () => [props.storageId, props.directories, props.objects, props.fileType],
  () => {
    table.setPageIndex(0);
  },
  { deep: true },
);

const allRows = computed<BrowserRow[]>(() => [
  ...props.directories.map((value) => ({
    id: `directory:${value.prefix}`,
    kind: 'directory' as const,
    value,
  })),
  ...props.objects.map((value) => ({
    id: `object:${value.key}`,
    kind: 'object' as const,
    value,
  })),
]);

const storageClassOptions = computed(() =>
  [
    ...new Set(props.objects.map((item) => item.storageClass).filter(Boolean)),
  ].map((value) => ({ label: value as string, value: value as string })),
);

const filteredRows = computed(() =>
  allRows.value.filter((row) => {
    if (props.fileType === 'DIRECTORY') return row.kind === 'directory';
    if (
      props.fileType !== 'ALL' &&
      (row.kind === 'directory' || !matchesFileType(row.value, props.fileType))
    ) {
      return false;
    }
    return (
      row.kind === 'directory' ||
      !storageClass.value ||
      row.value.storageClass === storageClass.value
    );
  }),
);

const loadedEntryCount = computed(() => allRows.value.length);

function categoryIcon(category: SystemFileCenterApi.PreviewCategory) {
  return {
    AUDIO: 'lucide:audio-lines',
    IMAGE: 'lucide:image',
    PDF: 'lucide:file-text',
    SHEET: 'lucide:sheet',
    SLIDE: 'lucide:presentation',
    TEXT: 'lucide:file-code-2',
    UNSUPPORTED: 'lucide:file-question',
    VIDEO: 'lucide:video',
    WORD: 'lucide:file-type-2',
  }[category];
}

function categoryLabel(category: SystemFileCenterApi.PreviewCategory) {
  return $t(`page.system.fileCenter.fileCategories.${category}`);
}

function matchesFileType(
  object: SystemFileCenterApi.ObjectItem,
  type: Exclude<FileTypeFilter, 'ALL' | 'DIRECTORY'>,
) {
  const category = object.previewCategory;
  return (
    (type === 'DOCUMENT' && (category === 'PDF' || category === 'WORD')) ||
    (type === 'OTHER' && category === 'UNSUPPORTED') ||
    category === type
  );
}

function submitSearch() {
  emit('search', searchValue.value);
}

/** 表格列：与参考站一致，窄屏按列宽自动横向滚动 */
const columns: AppColumnDef<BrowserRow>[] = [
  {
    id: 'name',
    size: 320,
    cell: () => null,
    enableSorting: false,
    header: () => $t('page.system.fileCenter.name'),
  },
  {
    id: 'type',
    size: 120,
    cell: () => null,
    enableSorting: false,
    header: () => $t('page.system.fileCenter.type'),
  },
  {
    id: 'size',
    size: 110,
    cell: () => null,
    enableSorting: false,
    header: () => $t('page.system.fileCenter.size'),
  },
  {
    id: 'lastModified',
    size: 180,
    cell: () => null,
    enableSorting: false,
    header: () => $t('page.system.fileCenter.lastModified'),
  },
  {
    id: 'key',
    size: 240,
    cell: () => null,
    enableSorting: false,
    header: () => $t('page.system.fileCenter.objectKey'),
  },
  {
    id: 'storageClass',
    size: 130,
    cell: () => null,
    enableSorting: false,
    header: () => $t('page.system.fileCenter.storageClass'),
  },
  {
    id: 'actions',
    size: 110,
    cell: () => null,
    enableHiding: false,
    enableSorting: false,
    meta: {
      kind: 'actions',
      hideable: false,
      title: $t('page.system.fileCenter.actions'),
    },
    header: () =>
      h('div', { class: 'text-center' }, $t('page.system.fileCenter.actions')),
  },
];

const tableState = useDataTable<BrowserRow>({
  columns,
  data: filteredRows,
  initialPagination: { pageIndex: 0, pageSize: 20 },
  paginationMode: 'client',
});

const { table } = tableState;

/** 行操作：与参考站一致，28×28 图标按钮，悬停显示 title */
function rowActions(row: BrowserRow) {
  if (row.kind !== 'object') return [];
  return [
    {
      key: 'preview',
      label: $t('page.system.fileCenter.preview'),
      icon: Eye,
      disabled: !props.canPreview,
      onClick: () => emit('preview', row.value),
    },
    {
      key: 'download',
      label: $t('page.system.fileCenter.download'),
      icon: Download,
      disabled: !props.canDownload,
      onClick: () => emit('download', row.value),
    },
  ];
}
</script>

<template>
  <section class="object-browser flex min-h-0 flex-1 flex-col">
    <div class="object-browser-pathbar">
      <div class="object-browser-path min-w-0">
        <span class="object-browser-path-label">
          <IconifyIcon icon="lucide:folder-open" />
          {{ $t('page.system.fileCenter.currentDirectory') }}
        </span>
        <Breadcrumb class="object-browser-breadcrumb">
          <BreadcrumbList class="flex-nowrap">
            <BreadcrumbItem
              v-for="(crumb, index) in breadcrumbs"
              :key="crumb.prefix"
            >
              <BreadcrumbSeparator v-if="index > 0">
                <IconifyIcon icon="lucide:chevron-right" />
              </BreadcrumbSeparator>
              <BreadcrumbLink
                as="button"
                class="object-browser-crumb"
                type="button"
                @click="emit('directory', crumb.prefix)"
              >
                {{
                  index === 0
                    ? $t('page.system.fileCenter.bucketRoot')
                    : crumb.label
                }}
              </BreadcrumbLink>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <span class="object-browser-loaded">
        {{
          $t('page.system.fileCenter.loadedEntries', {
            count: loadedEntryCount,
          })
        }}
      </span>
    </div>

    <div class="mb-2 flex min-w-0 flex-wrap items-center gap-2">
      <div class="relative min-w-[12rem] flex-1">
        <Search
          class="pointer-events-none absolute top-1/2 left-2 z-10 size-3.5 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          v-model="searchValue"
          class="h-8 pl-7 text-sm"
          :aria-label="$t('page.system.fileCenter.searchPlaceholder')"
          :placeholder="$t('page.system.fileCenter.searchPlaceholder')"
          @keydown.enter="submitSearch"
        />
      </div>

      <Select v-model="storageClass">
        <SelectTrigger
          class="h-8 w-[min(14rem,100%)]"
          :aria-label="$t('page.system.fileCenter.storageClassFilter')"
        >
          <SelectValue
            :placeholder="$t('page.system.fileCenter.storageClassFilter')"
          />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem
              v-for="option in storageClassOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>

      <div class="flex gap-2">
        <Button size="sm" :disabled="loading" @click="submitSearch">
          {{ $t('page.system.fileCenter.search') }}
        </Button>
        <Button
          size="sm"
          variant="outline"
          :disabled="loading"
          @click="emit('refresh')"
        >
          <RefreshCw class="size-3.5" />
          {{ $t('page.system.fileCenter.refresh') }}
        </Button>
      </div>
    </div>

    <Alert v-if="error" class="mb-2" variant="destructive">
      <AlertTitle>
        {{ $t('page.system.fileCenter.loadFailed') }}
      </AlertTitle>
      <AlertDescription>{{ error }}</AlertDescription>
    </Alert>

    <DataTableRoot class="min-h-0 flex-1">
      <DataTableBody
        :empty-text="$t('page.system.fileCenter.emptyFilteredDirectory')"
        :loading="loading"
        :table="table"
      >
        <template #name="{ row }">
          <Button
            variant="ghost"
            type="button"
            class="h-8 max-w-[360px] justify-start gap-2 px-1 text-left hover:bg-transparent hover:text-primary"
            :disabled="row.kind === 'object' && !canPreview"
            @click="
              row.kind === 'directory'
                ? emit('directory', row.value.prefix)
                : emit('preview', row.value)
            "
          >
            <IconifyIcon
              :icon="
                row.kind === 'directory'
                  ? 'lucide:folder'
                  : categoryIcon(row.value.previewCategory)
              "
              class="size-4 shrink-0 text-primary"
            />
            <span class="truncate">{{ row.value.name }}</span>
          </Button>
        </template>

        <template #type="{ row }">
          <span class="text-xs">
            {{
              row.kind === 'directory'
                ? $t('page.system.fileCenter.directory')
                : categoryLabel(row.value.previewCategory)
            }}
          </span>
        </template>

        <template #size="{ row }">
          {{ row.kind === 'object' ? formatBytes(row.value.size) : '-' }}
        </template>

        <template #lastModified="{ row }">
          {{ row.kind === 'object' ? row.value.lastModified || '-' : '-' }}
        </template>

        <template #key="{ row }">
          <code
            v-if="row.kind === 'object'"
            class="block max-w-[260px] truncate text-xs"
            :title="row.value.key"
          >
            {{ row.value.key }}
          </code>
          <span v-else>-</span>
        </template>

        <template #storageClass="{ row }">
          {{ row.kind === 'object' ? row.value.storageClass || '-' : '-' }}
        </template>

        <template #actions="{ row }">
          <DataTableRowActions
            v-if="row.kind === 'object'"
            :actions="rowActions(row)"
          />
          <span v-else class="text-xs text-muted-foreground">-</span>
        </template>
      </DataTableBody>

      <DataTablePagination
        :loading="loading"
        :page-sizes="PAGE_SIZE_OPTIONS"
        :table="table"
        :total="filteredRows.length"
      />
    </DataTableRoot>

    <div v-if="canLoadMore" class="mt-2 flex justify-center">
      <Button
        size="sm"
        variant="outline"
        :disabled="loadingMore"
        @click="emit('loadMore')"
      >
        <Spinner v-if="loadingMore" />
        <Plus v-else class="size-3.5" />
        {{ loadingMore ? '加载中…' : $t('page.system.fileCenter.loadMore') }}
      </Button>
    </div>
  </section>
</template>

<style scoped>
.object-browser-pathbar {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  justify-content: space-between;
  min-height: 2.25rem;
  padding: 0.125rem 0.5rem;
  margin-bottom: 0.5rem;
  background: hsl(var(--muted) / 20%);
  border: 1px solid hsl(var(--border));
  border-radius: 0.5rem;
}

.object-browser-path {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  min-width: 0;
}

.object-browser-path-label {
  display: inline-flex;
  flex: none;
  gap: 0.375rem;
  align-items: center;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
}

.object-browser-breadcrumb {
  display: flex;
  gap: 0.125rem;
  align-items: center;
  min-width: 0;
  overflow-x: auto;
}

.object-browser-crumb {
  flex: none;
  min-height: 1.75rem;
  padding: 0 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: hsl(var(--foreground));
  white-space: nowrap;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 0.375rem;
}

.object-browser-crumb:hover {
  color: hsl(var(--primary));
  background: hsl(var(--primary) / 8%);
}

.object-browser-crumb:focus-visible {
  outline: 2px solid hsl(var(--primary));
  outline-offset: 1px;
}

.object-browser-loaded {
  flex: none;
  padding: 0.35rem 0.5rem;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  color: hsl(var(--muted-foreground));
  background: hsl(var(--muted) / 65%);
  border-radius: 0.375rem;
}

@media (max-width: 767px) {
  .object-browser {
    flex: none;
  }
}

@media (max-width: 479px) {
  .object-browser-pathbar {
    flex-direction: column;
    align-items: stretch;
  }

  .object-browser-loaded {
    align-self: flex-start;
  }
}
</style>
