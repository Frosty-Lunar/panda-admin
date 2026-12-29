<script setup lang="ts" generic="TData extends RowData">
import type { RowData } from '@tanstack/vue-table';

import type { HTMLAttributes } from 'vue';

import type {
  AppColumn,
  AppColumnVisibilityState,
  AppTable,
} from './app-table';

import type {
  TableColumnAlign,
  TableColumnMeta,
  TableDateFormatCode,
  TableFieldType,
  TableNumberGrouping,
  TableViewColumnConfig,
} from '#/api/system/view-template';

import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';

import { useSortable } from '@panda-core/composables';
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Columns3,
  GripVertical,
  ListFilter,
  RotateCcw,
  Search,
  X,
} from '@panda-core/icons';
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldContent,
  FieldGroup,
  FieldLabel,
  FieldTitle,
  Input,
  PandaSelect,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import { listDictTypes } from '#/api/system/dictType';
import { getViewColumnMeta } from '#/api/system/view-template';
import { $t } from '#/locales';

export interface DataTableSettingsQueryField {
  key: string;
  label: string;
  defaultVisible?: boolean;
}

export type DataTableSettingsMode = 'columns' | 'query';

const props = withDefaults(
  defineProps<{
    mode: DataTableSettingsMode;
    table: AppTable<TData>;
    queryFields?: DataTableSettingsQueryField[];
    dictTypeOptions?: string[];
    triggerClass?: HTMLAttributes['class'];
    loading?: boolean;
    saving?: boolean;
    saveError?: Error | null;
    /** 页面标识：用于取该页面对应库表的列类型默认值 */
    pageKey?: string;
  }>(),
  {
    dictTypeOptions: () => [],
    pageKey: '',
    queryFields: () => [],
    saveError: null,
    triggerClass: undefined,
  },
);

const emit = defineEmits<{
  reset: [];
}>();

const queryVisibility = defineModel<Record<string, boolean>>({
  default: () => ({}),
});
const columnConfig = defineModel<Record<string, TableViewColumnConfig>>(
  'columnConfig',
  { default: () => ({}) },
);
const open = defineModel<boolean>('open', { default: false });

const fieldTypeOptions = computed(() => [
  { label: $t('common.fieldType.text'), value: 'text' },
  { label: $t('common.fieldType.number'), value: 'number' },
  { label: $t('common.fieldType.date'), value: 'date' },
  { label: $t('common.fieldType.dict'), value: 'dict' },
  { label: $t('common.fieldType.status'), value: 'status' },
]);

const dateFormatOptions = computed(() => [
  { label: '2026-03-04', value: 'date' },
  { label: '2026/03/04', value: 'dateSlash' },
  { label: '2026年03月04日', value: 'dateCn' },
  { label: '2026-03-04 15:30', value: 'dateTimeMinute' },
  { label: '2026-03-04 15:30:45', value: 'dateTime' },
  { label: '15:30', value: 'time' },
]);

const decimalsOptions = [0, 1, 2, 3, 4].map((value) => ({
  label: value === 0 ? '整数' : `${value} 位小数`,
  value: String(value),
}));

const groupingOptions = [
  { label: '不分组', value: 'none' },
  { label: '1,234,567.89', value: 'comma' },
  { label: '1.234.567,89', value: 'dot' },
  { label: '1 234 567,89', value: 'space' },
];

const alignOptions = [
  { label: '左对齐', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '右对齐', value: 'right' },
];

/** 当前页对应库表的列类型，用于给字段类型 / 日期格式提供默认值。 */
const columnMeta = ref<Record<string, TableColumnMeta>>({});

/** 系统全部字典类型，供字典列直接选择，而不是只在本页白名单里挑。 */
const systemDictTypes = ref<Array<{ label: string; value: string }>>([]);
const dictLoading = ref(false);

async function loadMeta() {
  if (!props.pageKey) return;
  try {
    const rows = await getViewColumnMeta(props.pageKey);
    columnMeta.value = Object.fromEntries(
      rows.map((row) => [row.columnName, row]),
    );
  } catch {
    // 元数据只用于默认值提示，取不到时按原配置展示，不阻塞设置面板。
    columnMeta.value = {};
  }
}

async function loadDictTypes() {
  if (systemDictTypes.value.length > 0) return;
  dictLoading.value = true;
  try {
    const records = await listDictTypes();
    systemDictTypes.value = records.map((record) => ({
      label: record.nameZhCn || record.typeCode,
      value: record.typeCode,
    }));
  } catch {
    systemDictTypes.value = [];
  } finally {
    dictLoading.value = false;
  }
}

watch(
  () => [open.value, props.pageKey] as const,
  async ([visible]) => {
    if (!visible) return;
    await loadMeta();
    if (showTableFields.value) await loadDictTypes();
  },
  { immediate: true },
);

function metaFor(column: AppColumn<TData>) {
  return columnMeta.value[column.id];
}

/**
 * 日期格式默认值：显式配置 > 库表列类型的推断。
 *
 * 日期与日期时间已合并成一种字段类型，是否显示时间完全由格式决定，
 * 所以这里只按 MySQL 类型（date / datetime / time）挑一个合理的初值。
 */
function resolveDateFormat(column: AppColumn<TData>): string {
  return (
    configFor(column).dateFormat ??
    metaFor(column)?.suggestedDateFormat ??
    'date'
  );
}

const hideableColumns = computed(() =>
  props.table
    .getAllColumns()
    .filter(
      (column) =>
        column.getCanHide() && column.columnDef.meta?.hideable !== false,
    ),
);

/** 搜索词只过滤可见列表，不影响表格列本身。 */
const keyword = ref('');

/** 展开次级配置（字段类型、字典、列宽）的列 id。默认收起，保持首屏紧凑。 */
const expandedColumnIds = ref<string[]>([]);

const filteredColumns = computed(() => {
  const term = keyword.value.trim().toLowerCase();
  if (!term) return hideableColumns.value;
  return hideableColumns.value.filter((column) => {
    const label = displayNameFor(column).toLowerCase();
    return label.includes(term) || column.id.toLowerCase().includes(term);
  });
});

const allFilteredVisible = computed(
  () =>
    filteredColumns.value.length > 0 &&
    filteredColumns.value.every((column) => column.getIsVisible()),
);

function isExpanded(columnId: string) {
  return expandedColumnIds.value.includes(columnId);
}

function toggleExpanded(columnId: string) {
  const expanding = !isExpanded(columnId);
  expandedColumnIds.value = expanding
    ? [...expandedColumnIds.value, columnId]
    : expandedColumnIds.value.filter((id) => id !== columnId);
  // 展开后的详情在长列表末尾，等布局完成后把这一行带进视野，
  // 否则用户要点开列表底部的列才看得见新控件。
  if (!expanding) return;
  void nextTick(() => {
    document
      .querySelector(`[data-column-row="${columnId}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

/** 一次切换当前筛选出的所有列，避免逐条勾选。 */
function toggleAllFiltered() {
  const next = !allFilteredVisible.value;
  for (const column of filteredColumns.value) {
    if (column.getIsVisible() !== next) toggleColumn(column);
  }
}

/** 列表容器：拖拽排序只在自己的行之间搬动。 */
const listRef = ref<HTMLElement>();

type SortableInstance = Awaited<
  ReturnType<ReturnType<typeof useSortable>['initializeSortable']>
>;

let sortable: null | SortableInstance = null;

/**
 * 把拖拽后的可见顺序写回完整列顺序，被搜索过滤掉的列保持原位。
 * 只在无搜索词时启用拖拽，因此 visibleIds 就是完整可隐藏列顺序。
 */
function applyColumnOrder(
  visibleIds: string[],
  oldIndex: number,
  newIndex: number,
) {
  const movedId = visibleIds[oldIndex];
  if (!movedId) return;
  const reordered = [...visibleIds];
  reordered.splice(oldIndex, 1);
  reordered.splice(newIndex, 0, movedId);

  const full = props.table.getAllLeafColumns().map((column) => column.id);
  const slots = full
    .map((id, index) => (visibleIds.includes(id) ? index : -1))
    .filter((index) => index >= 0);
  const nextOrder = [...full];
  slots.forEach((slot, offset) => {
    const id = reordered[offset];
    if (id) nextOrder[slot] = id;
  });
  props.table.setColumnOrder(nextOrder);
}

/** 只在弹窗打开且列表容器已渲染时创建实例，关闭即销毁。 */
watch(
  () => open.value,
  async (visible) => {
    await nextTick();
    sortable?.destroy();
    sortable = null;
    if (!visible || !listRef.value) return;
    const { initializeSortable } = useSortable(listRef.value, {
      animation: 150,
      handle: '[data-column-drag-handle]',
      onEnd: ({ newIndex, oldIndex }) => {
        if (newIndex === undefined || oldIndex === undefined) return;
        if (newIndex === oldIndex) return;
        applyColumnOrder(
          filteredColumns.value.map((column) => column.id),
          oldIndex,
          newIndex,
        );
      },
    });
    sortable = await initializeSortable();
    sortable.options.disabled = keyword.value.trim().length > 0;
  },
);

/** 搜索过滤后禁用拖拽：此时行是子集，拖动会打乱未匹配的列。 */
watch(keyword, (value) => {
  if (sortable) sortable.options.disabled = value.trim().length > 0;
});

onBeforeUnmount(() => {
  sortable?.destroy();
  sortable = null;
});

const defaultQueryVisibility = computed<Record<string, boolean>>(() =>
  Object.fromEntries(
    props.queryFields.map((field) => [
      field.key,
      field.defaultVisible !== false,
    ]),
  ),
);

const defaultColumnVisibility = computed<AppColumnVisibilityState>(() =>
  Object.fromEntries(
    props.table
      .getAllLeafColumns()
      .filter((column) => column.getCanHide())
      .map((column) => [
        column.id,
        column.columnDef.meta?.defaultVisible !== false,
      ]),
  ),
);

const visibleColumnCount = computed(
  () => props.table.getVisibleLeafColumns().length,
);

const showQueryFields = computed(
  () => props.mode === 'query' && props.queryFields.length > 0,
);

const showTableFields = computed(() => props.mode === 'columns');

const visibleQueryFieldCount = computed(
  () =>
    props.queryFields.filter(
      (field) => queryVisibility.value[field.key] !== false,
    ).length,
);

const settingsTitle = computed(() =>
  props.mode === 'query' ? $t('common.filterView') : $t('common.listDisplay'),
);

const settingsDescription = computed(() =>
  props.mode === 'query'
    ? $t('common.filterViewDescription')
    : $t('common.listDisplayDescription'),
);

const saveStateText = computed(() => {
  if (props.loading) return $t('common.viewLoading');
  if (props.saving) return $t('common.viewSaving');
  if (props.saveError) return $t('common.viewSaveError');
  return $t('common.viewSavedToAccount');
});

function columnTitle(column: AppColumn<TData>) {
  const title = column.columnDef.meta?.title;
  if (title) return title;
  const header = column.columnDef.header;
  return typeof header === 'string' ? header : column.id;
}

function configFor(column: AppColumn<TData>) {
  return columnConfig.value[column.id] ?? {};
}

function displayNameFor(column: AppColumn<TData>) {
  return configFor(column).displayName ?? columnTitle(column);
}

/** 字段类型：用户配置 > 列声明 > 库表类型推断 > 文本。 */
function fieldTypeFor(column: AppColumn<TData>): TableFieldType {
  return (
    configFor(column).fieldType ??
    column.columnDef.meta?.fieldType ??
    metaFor(column)?.suggestedFieldType ??
    'text'
  );
}

function dictTypeFor(column: AppColumn<TData>) {
  return configFor(column).dictType ?? column.columnDef.meta?.dictType ?? '';
}

function widthFor(column: AppColumn<TData>) {
  return configFor(column).width ?? column.getSize();
}

function updateConfig(
  columnId: string,
  patch: Partial<TableViewColumnConfig>,
  removeKeys: Array<keyof TableViewColumnConfig> = [],
) {
  const nextColumn = Object.fromEntries(
    Object.entries({
      ...columnConfig.value[columnId],
      ...patch,
    }).filter(
      ([key]) => !removeKeys.includes(key as keyof TableViewColumnConfig),
    ),
  ) as TableViewColumnConfig;
  columnConfig.value = {
    ...columnConfig.value,
    [columnId]: nextColumn,
  };
}

function toggleColumn(column: AppColumn<TData>) {
  if (!column.getCanHide()) return;
  const visible = !column.getIsVisible();
  column.toggleVisibility(visible);
  updateConfig(column.id, { visible });
}

function toggleQueryField(key: string) {
  queryVisibility.value = {
    ...queryVisibility.value,
    [key]: !queryVisibility.value[key],
  };
}

function setDisplayName(column: AppColumn<TData>, value: string) {
  const text = value.trim();
  const fallback = column.columnDef.meta?.title;
  updateConfig(column.id, {
    displayName: text || fallback || column.id,
  });
}

function handleDisplayNameChange(column: AppColumn<TData>, event: Event) {
  setDisplayName(column, (event.target as HTMLInputElement).value);
}

function setFieldType(column: AppColumn<TData>, value: string) {
  const fieldType = value as TableFieldType;
  const defaultFieldType = column.columnDef.meta?.fieldType;
  const removeKeys: Array<keyof TableViewColumnConfig> = [];
  if (fieldType === defaultFieldType && !configFor(column).dictType) {
    removeKeys.push('fieldType');
  }
  if (fieldType !== 'dict' && fieldType !== 'status') {
    removeKeys.push('dictType');
  }
  updateConfig(column.id, { fieldType }, removeKeys);
}

function setDictType(column: AppColumn<TData>, value: string) {
  const dictType = value.trim();
  updateConfig(
    column.id,
    dictType ? { dictType } : {},
    dictType ? [] : ['dictType'],
  );
}

/** 只有字典 / 状态列需要字典类型，其余类型不显示该字段。 */
function isDictLike(column: AppColumn<TData>) {
  const fieldType = fieldTypeFor(column);
  return fieldType === 'dict' || fieldType === 'status';
}

function isDateLike(column: AppColumn<TData>) {
  return fieldTypeFor(column) === 'date';
}

/** 小数位：显式配置优先；未配置时按库表 numeric_scale 给默认值。 */
function decimalsFor(column: AppColumn<TData>): string {
  const configured = configFor(column).decimals;
  if (configured !== undefined) return String(configured);
  const scale = metaFor(column)?.numericScale;
  return String(typeof scale === 'number' && scale > 0 ? scale : 0);
}

function setDecimals(column: AppColumn<TData>, value: number) {
  const decimals = Math.min(6, Math.max(0, Math.trunc(value) || 0));
  updateConfig(column.id, { decimals });
}

function setDateFormat(column: AppColumn<TData>, value: string) {
  updateConfig(column.id, {
    dateFormat: value as TableDateFormatCode,
  });
}

function setGrouping(column: AppColumn<TData>, value: string) {
  updateConfig(column.id, {
    numberGrouping: value as TableNumberGrouping,
  });
}

function setAlign(column: AppColumn<TData>, value: string) {
  updateConfig(column.id, { align: value as TableColumnAlign });
}

/** 倍数：非正数视为清除，避免出现 0 倍把整列压成 0。 */
function setNumberScale(column: AppColumn<TData>, event: Event) {
  const raw = (event.target as HTMLInputElement).value.trim();
  if (!raw) {
    updateConfig(column.id, {}, ['numberScale']);
    return;
  }
  const scale = Number(raw);
  if (!Number.isFinite(scale) || scale <= 0) {
    updateConfig(column.id, {}, ['numberScale']);
    return;
  }
  updateConfig(column.id, { numberScale: scale });
}

/** 前后缀：空白即视为不设置，避免落库只有空格的值。 */
function setAffix(
  column: AppColumn<TData>,
  field: 'prefix' | 'suffix',
  event: Event,
) {
  const text = (event.target as HTMLInputElement).value.trim().slice(0, 16);
  updateConfig(column.id, text ? { [field]: text } : {}, text ? [] : [field]);
}

function alignFor(column: AppColumn<TData>) {
  return (
    configFor(column).align ??
    (fieldTypeFor(column) === 'number' ? 'right' : 'left')
  );
}

function setWidth(column: AppColumn<TData>, value: number | string) {
  const width = Math.min(600, Math.max(48, Number(value) || column.getSize()));
  updateConfig(column.id, { width });
  props.table.setColumnSizing({
    ...props.table.atoms.columnSizing.get(),
    [column.id]: width,
  });
}

function handleWidthChange(column: AppColumn<TData>, event: Event) {
  setWidth(column, (event.target as HTMLInputElement).value);
}

function moveColumn(columnId: string, direction: -1 | 1) {
  const centerColumns = hideableColumns.value.map((column) => column.id);
  const index = centerColumns.indexOf(columnId);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= centerColumns.length) return;

  const nextCenter = centerColumns.map((id, position) => {
    if (position === index) return centerColumns[target] ?? id;
    if (position === target) return centerColumns[index] ?? id;
    return id;
  });
  const allColumns = props.table.getAllLeafColumns().map((column) => column.id);
  const before = allColumns.filter(
    (id) => !centerColumns.includes(id) && id !== 'actions',
  );
  const afterActions = allColumns.includes('actions') ? ['actions'] : [];
  props.table.setColumnOrder([...before, ...nextCenter, ...afterActions]);
}

function resetSettings() {
  if (showQueryFields.value) {
    queryVisibility.value = { ...defaultQueryVisibility.value };
  }
  if (showTableFields.value) {
    props.table.setColumnVisibility({ ...defaultColumnVisibility.value });
    // 顺序与逐列配置也是视图的一部分：恢复默认要把拖拽 / 上下移造成的
    // 顺序、以及改过的名称、类型、字典、宽度一起还原。
    props.table.setColumnOrder([]);
    columnConfig.value = {};
    expandedColumnIds.value = [];
    keyword.value = '';
  }
  emit('reset');
}

function canMove(columnId: string, direction: -1 | 1) {
  const columns = hideableColumns.value.map((column) => column.id);
  const index = columns.indexOf(columnId);
  return (
    index !== -1 && index + direction >= 0 && index + direction < columns.length
  );
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogTrigger as-child>
      <Button
        :class="
          cn(
            'gap-2 border-border/70 bg-background shadow-xs',
            $props.triggerClass,
          )
        "
        type="button"
        variant="outline"
      >
        <ListFilter v-if="mode === 'query'" class="size-4" />
        <Columns3 v-else class="size-4" />
        <span>{{ settingsTitle }}</span>
      </Button>
    </DialogTrigger>

    <!-- 内置关闭按钮绝对定位在右上角，会和重置按钮叠在一起，改由下方工具组提供 -->
    <DialogContent
      class="flex max-h-[min(44rem,90vh)] w-[min(72rem,calc(100vw-2rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(72rem,calc(100vw-2rem))]"
      :show-close-button="false"
    >
      <DialogHeader
        class="flex-row items-start justify-between gap-3 space-y-0 border-b border-border/70 px-5 py-4 text-left"
      >
        <div class="min-w-0">
          <DialogTitle class="text-base font-semibold">
            {{ settingsTitle }}
          </DialogTitle>
          <DialogDescription class="mt-1 text-xs text-muted-foreground">
            {{ settingsDescription }}
          </DialogDescription>
        </div>
        <div class="mt-0.5 flex shrink-0 items-center gap-1">
          <Button
            :aria-label="$t('common.resetView')"
            class="text-muted-foreground"
            size="icon-sm"
            :title="$t('common.resetView')"
            type="button"
            variant="ghost"
            @click="resetSettings"
          >
            <RotateCcw class="size-4" />
          </Button>
          <DialogClose as-child>
            <Button
              :aria-label="$t('common.close')"
              class="text-muted-foreground"
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <X class="size-4" />
            </Button>
          </DialogClose>
        </div>
      </DialogHeader>

      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <section v-if="showQueryFields" class="flex flex-col gap-2 py-3">
          <div class="flex items-center justify-between gap-3 px-5">
            <h4 class="text-xs font-semibold tracking-wide text-foreground">
              {{ $t('common.queryConditions') }}
            </h4>
            <span class="text-[11px] text-muted-foreground">
              {{
                $t('common.visibleFilterFields', {
                  count: visibleQueryFieldCount,
                })
              }}
            </span>
          </div>
          <FieldGroup
            class="grid gap-x-5 gap-y-0 border-y border-border/60 px-5 py-1 sm:grid-cols-2"
          >
            <Field
              v-for="field in queryFields"
              :key="field.key"
              class="gap-2.5"
              orientation="horizontal"
            >
              <Checkbox
                :id="`query-field-${field.key}`"
                :aria-label="
                  $t('common.showQueryField', { label: field.label })
                "
                :model-value="queryVisibility[field.key] !== false"
                @update:model-value="toggleQueryField(field.key)"
              />
              <FieldLabel
                class="min-w-0 flex-1 truncate text-sm font-normal text-foreground"
                :for="`query-field-${field.key}`"
              >
                {{ field.label }}
              </FieldLabel>
            </Field>
          </FieldGroup>
        </section>

        <section v-if="showTableFields" class="flex flex-col gap-2 py-3">
          <div class="flex items-center justify-between gap-3 px-5">
            <h4 class="text-xs font-semibold tracking-wide text-foreground">
              {{ $t('common.tableFields') }}
            </h4>
            <span class="text-[11px] text-muted-foreground">
              {{ $t('common.visibleColumns', { count: visibleColumnCount }) }}
            </span>
          </div>

          <div class="flex items-center gap-2 px-5">
            <div class="relative min-w-0 flex-1">
              <Search
                class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                v-model="keyword"
                aria-label="搜索列"
                class="pl-8"
                placeholder="搜索列名称"
              />
            </div>
            <Button
              class="shrink-0 text-muted-foreground"
              :disabled="filteredColumns.length === 0"
              type="button"
              variant="ghost"
              @click="toggleAllFiltered"
            >
              {{ allFilteredVisible ? '全部隐藏' : '全部显示' }}
            </Button>
          </div>

          <div ref="listRef" class="border-y border-border/60">
            <div
              v-for="column in filteredColumns"
              :key="column.id"
              class="border-b border-border/60 last:border-b-0"
              :data-column-row="column.id"
            >
              <div
                class="flex items-center gap-2 px-5 py-1.5 transition-colors hover:bg-muted/40"
              >
                <button
                  :aria-label="`拖动排序：${columnTitle(column)}`"
                  class="cursor-grab touch-none text-muted-foreground/50 hover:text-muted-foreground active:cursor-grabbing"
                  data-column-drag-handle
                  type="button"
                >
                  <GripVertical aria-hidden="true" class="size-3.5" />
                </button>
                <Checkbox
                  :id="`column-visible-${column.id}`"
                  :aria-label="
                    $t('common.showTableColumn', {
                      label: columnTitle(column),
                    })
                  "
                  :model-value="column.getIsVisible()"
                  @update:model-value="toggleColumn(column)"
                />
                <div
                  class="min-w-0 flex-1"
                  :class="!column.getIsVisible() && 'text-muted-foreground'"
                >
                  <Input
                    :aria-label="$t('common.columnDisplayName')"
                    class="border-transparent bg-transparent shadow-none hover:border-input focus-visible:bg-background"
                    :model-value="displayNameFor(column)"
                    :placeholder="columnTitle(column)"
                    @change="handleDisplayNameChange(column, $event)"
                  />
                </div>
                <Button
                  :aria-label="`配置${columnTitle(column)}`"
                  class="shrink-0 text-muted-foreground"
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                  @click="toggleExpanded(column.id)"
                >
                  <ChevronRight
                    class="size-4 transition-transform"
                    :class="isExpanded(column.id) && 'rotate-90'"
                  />
                </Button>
              </div>

              <div
                v-if="isExpanded(column.id)"
                class="grid grid-cols-2 gap-3 bg-muted/20 px-5 py-3 pl-12 sm:grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]"
              >
                <Field class="gap-1">
                  <FieldTitle
                    class="text-[11px] font-normal text-muted-foreground"
                  >
                    {{ $t('common.columnFieldType') }}
                  </FieldTitle>
                  <FieldContent>
                    <PandaSelect
                      :aria-label="$t('common.columnFieldType')"
                      class="w-full bg-background"
                      :model-value="fieldTypeFor(column)"
                      :options="fieldTypeOptions"
                      @update:model-value="
                        setFieldType(column, String($event ?? 'text'))
                      "
                    />
                  </FieldContent>
                </Field>

                <Field v-if="isDictLike(column)" class="gap-1 sm:col-span-2">
                  <FieldTitle
                    class="text-[11px] font-normal text-muted-foreground"
                  >
                    {{ $t('common.columnDictType') }}
                  </FieldTitle>
                  <FieldContent>
                    <PandaSelect
                      :aria-label="$t('common.columnDictType')"
                      allow-clear
                      class="w-full bg-background"
                      clear-value=""
                      :model-value="dictTypeFor(column)"
                      :options="systemDictTypes"
                      :placeholder="
                        dictLoading
                          ? '字典加载中…'
                          : $t('common.columnDictTypePlaceholder')
                      "
                      @update:model-value="
                        setDictType(column, String($event ?? ''))
                      "
                    />
                  </FieldContent>
                </Field>

                <template v-if="fieldTypeFor(column) === 'number'">
                  <Field class="gap-1">
                    <FieldTitle
                      class="text-[11px] font-normal text-muted-foreground"
                    >
                      小数位
                    </FieldTitle>
                    <FieldContent>
                      <PandaSelect
                        aria-label="小数位"
                        class="w-full bg-background"
                        :model-value="decimalsFor(column)"
                        :options="decimalsOptions"
                        @update:model-value="
                          setDecimals(column, Number($event ?? 0))
                        "
                      />
                    </FieldContent>
                  </Field>

                  <Field class="gap-1">
                    <FieldTitle
                      class="text-[11px] font-normal text-muted-foreground"
                    >
                      千分位
                    </FieldTitle>
                    <FieldContent>
                      <PandaSelect
                        aria-label="千分位"
                        class="w-full bg-background"
                        :model-value="
                          configFor(column).numberGrouping ?? 'none'
                        "
                        :options="groupingOptions"
                        @update:model-value="
                          setGrouping(column, String($event ?? 'none'))
                        "
                      />
                    </FieldContent>
                  </Field>

                  <Field class="gap-1">
                    <FieldTitle
                      class="text-[11px] font-normal text-muted-foreground"
                    >
                      倍数
                    </FieldTitle>
                    <FieldContent>
                      <Input
                        aria-label="倍数"
                        class="bg-background tabular-nums"
                        min="0.000001"
                        :model-value="configFor(column).numberScale ?? ''"
                        placeholder="1"
                        step="any"
                        type="number"
                        @change="setNumberScale(column, $event)"
                      />
                    </FieldContent>
                  </Field>
                </template>

                <Field v-if="isDateLike(column)" class="gap-1">
                  <FieldTitle
                    class="text-[11px] font-normal text-muted-foreground"
                  >
                    日期格式
                  </FieldTitle>
                  <FieldContent>
                    <PandaSelect
                      aria-label="日期格式"
                      class="w-full bg-background"
                      :model-value="resolveDateFormat(column)"
                      :options="dateFormatOptions"
                      @update:model-value="
                        setDateFormat(column, String($event ?? 'date'))
                      "
                    />
                  </FieldContent>
                </Field>

                <Field class="gap-1">
                  <FieldTitle
                    class="text-[11px] font-normal text-muted-foreground"
                  >
                    对齐
                  </FieldTitle>
                  <FieldContent>
                    <PandaSelect
                      aria-label="对齐"
                      class="w-full bg-background"
                      :model-value="alignFor(column)"
                      :options="alignOptions"
                      @update:model-value="
                        setAlign(column, String($event ?? 'left'))
                      "
                    />
                  </FieldContent>
                </Field>

                <Field class="gap-1">
                  <FieldTitle
                    class="text-[11px] font-normal text-muted-foreground"
                  >
                    前缀
                  </FieldTitle>
                  <FieldContent>
                    <Input
                      aria-label="前缀"
                      class="bg-background"
                      maxlength="16"
                      :model-value="configFor(column).prefix ?? ''"
                      placeholder="如 ¥"
                      @change="setAffix(column, 'prefix', $event)"
                    />
                  </FieldContent>
                </Field>

                <Field class="gap-1">
                  <FieldTitle
                    class="text-[11px] font-normal text-muted-foreground"
                  >
                    后缀
                  </FieldTitle>
                  <FieldContent>
                    <Input
                      aria-label="后缀"
                      class="bg-background"
                      maxlength="16"
                      :model-value="configFor(column).suffix ?? ''"
                      placeholder="如 元"
                      @change="setAffix(column, 'suffix', $event)"
                    />
                  </FieldContent>
                </Field>

                <Field class="gap-1">
                  <FieldTitle
                    class="text-[11px] font-normal text-muted-foreground"
                  >
                    {{ $t('common.columnWidth') }}
                  </FieldTitle>
                  <FieldContent>
                    <Input
                      :aria-label="$t('common.columnWidth')"
                      class="bg-background tabular-nums"
                      max="600"
                      min="48"
                      :model-value="widthFor(column)"
                      step="8"
                      type="number"
                      @change="handleWidthChange(column, $event)"
                    />
                  </FieldContent>
                </Field>

                <div class="flex items-center gap-1 sm:col-span-3">
                  <Button
                    :aria-label="
                      $t('common.moveColumnUp', {
                        label: columnTitle(column),
                      })
                    "
                    class="gap-1 text-muted-foreground"
                    :disabled="!canMove(column.id, -1)"
                    size="sm"
                    type="button"
                    variant="ghost"
                    @click="moveColumn(column.id, -1)"
                  >
                    <ArrowUp class="size-3.5" />
                    {{ $t('common.moveUp') }}
                  </Button>
                  <Button
                    :aria-label="
                      $t('common.moveColumnDown', {
                        label: columnTitle(column),
                      })
                    "
                    class="gap-1 text-muted-foreground"
                    :disabled="!canMove(column.id, 1)"
                    size="sm"
                    type="button"
                    variant="ghost"
                    @click="moveColumn(column.id, 1)"
                  >
                    <ArrowDown class="size-3.5" />
                    {{ $t('common.moveDown') }}
                  </Button>
                </div>
              </div>
            </div>

            <p
              v-if="filteredColumns.length === 0"
              class="px-5 py-6 text-center text-xs text-muted-foreground"
            >
              没有匹配「{{ keyword }}」的列
            </p>
          </div>
        </section>
      </div>

      <DialogFooter
        class="flex-row items-center justify-between gap-3 border-t border-border/70 bg-muted/25 px-5 py-3 sm:justify-between"
      >
        <Badge
          :class="
            saveError
              ? 'border-transparent bg-destructive/10 text-destructive'
              : saving || loading
                ? 'border-transparent bg-primary/10 text-primary'
                : 'border-transparent bg-emerald-500/10 text-emerald-700'
          "
          variant="outline"
        >
          {{ saveStateText }}
        </Badge>
        <DialogClose as-child>
          <Button class="px-4" type="button" variant="outline">
            {{ $t('common.close') }}
          </Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
