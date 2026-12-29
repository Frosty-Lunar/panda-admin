<script setup lang="ts" generic="TData extends RowData">
import type { RowData } from '@tanstack/vue-table';

import type { HTMLAttributes } from 'vue';

import type {
  DataTableAdvancedQuery,
  DataTableQueryField,
} from './advanced-query';
import type { AppTable } from './app-table';
import type { DataTableSettingsQueryField } from './DataTableSettings.vue';

import type { TableViewColumnConfig } from '#/api/system/view-template';

import { computed, provide, ref } from 'vue';

import { RotateCcw, Search } from '@panda-core/icons';
import {
  Button,
  Card,
  CardContent,
  message,
  ToggleGroup,
  ToggleGroupItem,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import { $t } from '#/locales';

import { createAdvancedQuery, normalizeAdvancedQuery } from './advanced-query';
import DataTableAdvancedFilter from './DataTableAdvancedFilter.vue';
import DataTableBody from './DataTableBody.vue';
import DataTableFilter from './DataTableFilter.vue';
import { DATA_TABLE_FILTER_CONTEXT } from './DataTableFilterContext';
import DataTablePagination from './DataTablePagination.vue';
import DataTableRoot from './DataTableRoot.vue';
import DataTableSettings from './DataTableSettings.vue';
import DataTableToolbar from './DataTableToolbar.vue';
import { usePageViewTemplate } from './use-page-view-template';

/**
 * 管理列表页的公共视图。
 *
 * 页面只提供筛选字段、工具栏动作和单元格插槽。基础/高级查询、查询字段
 * 显隐、列表字段设置、账号级视图模板以及表格卡片都在这里统一维护。
 */
const props = withDefaults(
  defineProps<{
    table: AppTable<TData>;
    total: number | string;
    /** 账号级视图模板的稳定标识；不传时视图设置只保留在当前页面会话 */
    pageKey?: string;
    /** 基础查询字段，按 key 控制显隐并持久化 */
    basicQueryFields?: DataTableSettingsQueryField[];
    /** 高级查询字段白名单；为空时不展示高级查询 */
    advancedQueryFields?: DataTableQueryField[];
    dictTypeOptions?: string[];
    ariaLabel?: string;
    class?: HTMLAttributes['class'];
    defaultFilterOpen?: boolean;
    emptyText?: string;
    filterCollapsible?: boolean;
    filterContentClass?: HTMLAttributes['class'];
    filterTitle?: string;
    loading?: boolean;
    pageSizes?: number[];
    showColumnToggle?: boolean;
    showListView?: boolean;
    showRefresh?: boolean;
    showFullscreen?: boolean;
    viewMode?: 'advanced' | 'basic';
  }>(),
  {
    pageKey: '',
    basicQueryFields: () => [],
    advancedQueryFields: () => [],
    dictTypeOptions: () => [],
    pageSizes: () => [10, 20, 50, 100],
    ariaLabel: undefined,
    class: undefined,
    emptyText: '暂无数据',
    defaultFilterOpen: true,
    filterCollapsible: true,
    filterContentClass: '',
    filterTitle: '查询条件',
    showColumnToggle: true,
    showListView: true,
    showRefresh: true,
    viewMode: 'basic',
  },
);

const emit = defineEmits<{
  bodyClick: [event: MouseEvent];
  refresh: [];
  reset: [];
  search: [];
}>();

const queryMode = defineModel<'advanced' | 'basic'>('queryMode', {
  default: 'basic',
});
const advancedQuery = defineModel<DataTableAdvancedQuery>('advancedQuery', {
  default: () => createAdvancedQuery([]),
});
const columnConfig = defineModel<Record<string, TableViewColumnConfig>>(
  'columnConfig',
  { default: () => ({}) },
);

const filterViewOpen = ref(false);
const listViewOpen = ref(false);
const queryFieldDefaults = computed(() =>
  Object.fromEntries(
    props.basicQueryFields.map((field) => [
      field.key,
      field.defaultVisible !== false,
    ]),
  ),
);

const viewTemplate = usePageViewTemplate({
  columnConfig,
  enabled: Boolean(props.pageKey),
  pageKey: props.pageKey,
  queryFieldDefaults: queryFieldDefaults.value,
  queryMode,
  table: () => props.table,
});

provide(DATA_TABLE_FILTER_CONTEXT, {
  queryVisibility: viewTemplate.queryVisibility,
});

const supportsAdvancedQuery = computed(
  () => props.advancedQueryFields.length > 0,
);
const supportsQuerySettings = computed(() => props.basicQueryFields.length > 0);

function setFilterViewOpen(value: boolean) {
  filterViewOpen.value = value;
  if (value) listViewOpen.value = false;
}

function setListViewOpen(value: boolean) {
  listViewOpen.value = value;
  if (value) filterViewOpen.value = false;
}

function setQueryMode(value: unknown) {
  if (value !== 'advanced' && value !== 'basic') return;
  if (
    value === 'advanced' &&
    advancedQuery.value.groups.length === 0 &&
    props.advancedQueryFields.length > 0
  ) {
    advancedQuery.value = createAdvancedQuery(props.advancedQueryFields);
  }
  queryMode.value = value;
}

function handleSearch() {
  if (queryMode.value === 'advanced' && supportsAdvancedQuery.value) {
    const normalized = normalizeAdvancedQuery(
      advancedQuery.value,
      props.advancedQueryFields,
    );
    if (!normalized) {
      message.warning($t('common.queryConditionIncomplete'));
      return;
    }
    advancedQuery.value = normalized;
  }
  emit('search');
}

function handleReset() {
  if (queryMode.value === 'advanced' && supportsAdvancedQuery.value) {
    advancedQuery.value = createAdvancedQuery(props.advancedQueryFields);
  }
  emit('reset');
}
</script>

<template>
  <DataTableRoot :class="cn('gap-3', props.class)">
    <DataTableFilter
      class="rounded-2xl border-border/70 bg-card p-3 shadow-[0_1px_2px_rgb(15_23_42/0.025)]"
      :collapsible="props.filterCollapsible"
      :content-class="props.filterContentClass"
      :default-open="props.defaultFilterOpen"
      :title="props.filterTitle"
      :view-mode="supportsAdvancedQuery ? queryMode : props.viewMode"
      @reset="handleReset"
      @search="handleSearch"
    >
      <template v-if="$slots['filter-header']" #header>
        <slot name="filter-header" />
      </template>
      <template
        v-else-if="supportsAdvancedQuery || supportsQuerySettings"
        #header
      >
        <div
          class="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2"
        >
          <div class="min-w-0 flex-1 basis-44">
            <slot name="filter-header">
              <div class="flex min-w-0 items-center gap-2">
                <h2 class="text-sm font-semibold text-foreground">
                  {{ props.filterTitle }}
                </h2>
                <span class="text-xs text-muted-foreground">
                  {{ $t('common.filterViewDescription') }}
                </span>
              </div>
            </slot>
          </div>
          <div class="flex max-w-full flex-wrap items-center gap-2">
            <ToggleGroup
              v-if="supportsAdvancedQuery"
              :model-value="queryMode"
              aria-label="查询模式"
              class="h-8 gap-0.5 rounded-md bg-muted p-0.5"
              size="sm"
              type="single"
              @update:model-value="setQueryMode"
            >
              <ToggleGroupItem
                class="h-7 px-3 text-xs font-medium text-muted-foreground transition-colors data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-sm"
                value="basic"
              >
                {{ $t('common.queryModeBasic') }}
              </ToggleGroupItem>
              <ToggleGroupItem
                class="h-7 px-3 text-xs font-medium text-muted-foreground transition-colors data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-sm"
                value="advanced"
              >
                {{ $t('common.queryModeAdvanced') }}
              </ToggleGroupItem>
            </ToggleGroup>
            <DataTableSettings
              v-if="supportsQuerySettings && queryMode === 'basic'"
              v-model="viewTemplate.queryVisibility.value"
              :loading="viewTemplate.loading.value"
              mode="query"
              :open="filterViewOpen"
              :query-fields="props.basicQueryFields"
              :save-error="viewTemplate.error.value"
              :saving="viewTemplate.saving.value"
              :table="props.table"
              trigger-class="h-8 shrink-0 px-2.5 text-xs"
              @reset="viewTemplate.resetPageView('query')"
              @update:open="setFilterViewOpen"
            />
          </div>
        </div>
      </template>

      <slot />

      <template v-if="$slots.advanced" #advanced>
        <slot name="advanced" />
      </template>
      <template v-else-if="supportsAdvancedQuery" #advanced>
        <DataTableAdvancedFilter
          v-model="advancedQuery"
          :fields="props.advancedQueryFields"
        />
      </template>

      <template v-if="$slots['filter-actions']" #actions>
        <slot name="filter-actions" />
      </template>
      <template v-else #actions>
        <Button
          class="h-9 gap-1.5 px-3 text-muted-foreground"
          type="button"
          variant="ghost"
          @click="handleReset"
        >
          <RotateCcw class="size-3.5" />
          {{ $t('common.reset') }}
        </Button>
        <Button class="h-9 gap-1.5 px-4" type="button" @click="handleSearch">
          <Search class="size-3.5" />
          {{ $t('common.query') }}
        </Button>
      </template>
    </DataTableFilter>

    <Card
      class="min-h-0 flex-1 gap-0 overflow-hidden rounded-2xl border-border/70 bg-card py-0 shadow-[0_1px_2px_rgb(15_23_42/0.025)]"
    >
      <CardContent class="flex min-h-0 flex-1 flex-col p-0">
        <DataTableToolbar
          class="border-b border-border/60 px-3 py-2"
          :loading="props.loading"
          :show-column-toggle="props.showColumnToggle"
          :show-refresh="props.showRefresh"
          :table="props.table"
          @refresh="emit('refresh')"
        >
          <template v-if="$slots['toolbar-actions']" #actions>
            <slot name="toolbar-actions" />
          </template>
          <template #tools>
            <slot name="tools" />
            <DataTableSettings
              v-if="supportsQuerySettings && props.showListView"
              v-model:column-config="columnConfig"
              :dict-type-options="props.dictTypeOptions"
              :loading="viewTemplate.loading.value"
              mode="columns"
              :open="listViewOpen"
              :page-key="props.pageKey"
              :save-error="viewTemplate.error.value"
              :saving="viewTemplate.saving.value"
              :table="props.table"
              trigger-class="h-8 text-xs"
              @reset="viewTemplate.resetPageView('columns')"
              @update:open="setListViewOpen"
            />
          </template>
        </DataTableToolbar>

        <DataTableBody
          :aria-label="props.ariaLabel"
          class="rounded-none border-0 shadow-none"
          :column-config="columnConfig"
          :empty-text="props.emptyText"
          :loading="props.loading"
          :table="props.table"
          variant="modern"
          @click="emit('bodyClick', $event)"
        >
          <template v-if="$slots.actions" #actions="{ row }">
            <slot name="actions" :row="row" />
          </template>
          <template v-if="$slots.loading" #loading>
            <slot name="loading" />
          </template>
        </DataTableBody>

        <DataTablePagination
          class="border-t border-border/60 px-3 py-2.5"
          :loading="props.loading"
          :page-sizes="props.pageSizes"
          :show-fullscreen="props.showFullscreen"
          :table="props.table"
          :total="props.total"
        />
      </CardContent>
    </Card>
  </DataTableRoot>
</template>
