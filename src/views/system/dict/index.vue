<script lang="ts" setup>
import type { SystemDictItemApi } from '#/api/system/dictItem';
import type { SystemDictTypeApi } from '#/api/system/dictType';
import type {
  AppColumnDef,
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, h, reactive, ref } from 'vue';

import { useAccess } from '@panda/access';
import { ColPage } from '@panda/common-ui';
import { preferences } from '@panda/preferences';
import { isEmpty } from '@panda/utils';

import { SquarePen, Trash2 } from '@panda-core/icons';
import { Input, message } from '@panda-core/shadcn-ui';

import {
  batchDeleteDictItem,
  deleteDictItem,
  pageDictItems,
  refreshDictItemCache,
} from '#/api/system/dictItem';
import {
  batchDeleteDictType,
  deleteDictType,
  getDictType,
  pageDictTypes,
} from '#/api/system/dictType';
import {
  actionsColumn,
  createAdvancedQuery,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  normalizeAdvancedQuery,
  selectionColumn,
  StatusBadge,
  useServerDataTable,
} from '#/components/data-table';
import { ACTION_ICON, TableAction } from '#/components/table-action';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';
import {
  clearDictCache,
  ensureDictsLoaded,
  refreshDictData,
} from '#/utils/dict';
import { toDictTone } from '#/utils/dict-tone';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import { getColorTypeText, getStatusText, getTagTypeText } from './data';
import DataForm from './modules/data-form.vue';
import TypeForm from './modules/type-form.vue';

const { dictItem: dictItemPermissionCodes, dictType: dictTypePermissionCodes } =
  SYSTEM_PERMISSION_CODES;

const { hasAccessByCodes } = useAccess();

interface DictTypeFilter {
  advancedQuery: DataTableAdvancedQuery;
  nameZhCn: string;
}

interface DictItemFilter {
  advancedQuery: DataTableAdvancedQuery;
  label: string;
}

function createDefaultTypeFilter(): DictTypeFilter {
  return { advancedQuery: createAdvancedQuery([]), nameZhCn: '' };
}

function createDefaultItemFilter(): DictItemFilter {
  return { advancedQuery: createAdvancedQuery([]), label: '' };
}

const typeFilter = reactive<DictTypeFilter>(createDefaultTypeFilter());
const itemFilter = reactive<DictItemFilter>(createDefaultItemFilter());

const typeQueryMode = ref<'advanced' | 'basic'>('basic');
const itemQueryMode = ref<'advanced' | 'basic'>('basic');
const DICT_TYPE_PAGE_KEY = 'system-dict-type';
const DICT_ITEM_PAGE_KEY = 'system-dict-item';

const typeBasicQueryFields = computed(() => [
  {
    key: 'nameZhCn',
    label: $t('page.system.dict.typeNameZhCn'),
    defaultVisible: true,
  },
]);

const itemBasicQueryFields = computed(() => [
  { key: 'label', label: $t('page.system.dict.label'), defaultVisible: true },
]);

const typeAdvancedQueryFields = computed<DataTableQueryField[]>(() => [
  { key: 'name', label: $t('page.system.dict.typeNameZhCn'), type: 'text' },
  { key: 'nameEn', label: $t('page.system.dict.typeNameEn'), type: 'text' },
  { key: 'typeCode', label: $t('page.system.dict.typeCode'), type: 'text' },
  {
    key: 'status',
    label: $t('page.system.dict.status'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
]);

const itemAdvancedQueryFields = computed<DataTableQueryField[]>(() => [
  { key: 'label', label: $t('page.system.dict.label'), type: 'text' },
  {
    key: 'value',
    label: $t('page.system.dict.value'),
    type: 'text',
  },
  {
    key: 'status',
    label: $t('page.system.dict.status'),
    type: 'number',
    operators: ['eq', 'ne'],
  },
]);

/**
 * 状态胶囊的语义色。
 *
 * 字典里 status 的 color_type 存的是十六进制色值，映射不出语义色，
 * 所以与 user/menu 页统一：启用（0）绿、停用灰。
 */
function statusTone(status?: number): 'muted' | 'success' {
  return status === 0 ? 'success' : 'muted';
}

/** 标签类型字典沿用 antd 色名，收敛成状态胶囊的语义色 */
function tagTypeTone(
  tagType?: string,
): 'danger' | 'default' | 'info' | 'muted' | 'success' | 'warning' {
  const tone = toDictTone(tagType);
  return tone === 'destructive' ? 'danger' : tone;
}

// ========== State ==========
const currentType = ref<null | SystemDictTypeApi.DictType>(null);
const typeFormRef = ref<InstanceType<typeof TypeForm>>();
const dataFormRef = ref<InstanceType<typeof DataForm>>();
const refreshCacheLoading = ref(false);

const isCurrentTypeDisabled = computed(() => currentType.value?.status === 1);
const currentTypeName = computed(() => {
  if (!currentType.value) return '';
  return preferences.app.locale === 'en-US'
    ? currentType.value.nameEn
    : currentType.value.nameZhCn;
});

// ========== Type table ==========

/** 列定义放在 computed 里，切换语言后表头随之更新 */
const typeColumns = computed<AppColumnDef<SystemDictTypeApi.DictType>[]>(() => [
  selectionColumn<SystemDictTypeApi.DictType>(),
  {
    accessorKey: 'nameZhCn',
    id: 'nameZhCn',
    size: 140,
    meta: { title: $t('page.system.dict.typeNameZhCn') },
    header: () => $t('page.system.dict.typeNameZhCn'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-medium text-foreground' },
        row.original.nameZhCn || '-',
      ),
  },
  {
    accessorKey: 'nameEn',
    id: 'nameEn',
    size: 140,
    meta: { title: $t('page.system.dict.typeNameEn') },
    header: () => $t('page.system.dict.typeNameEn'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.nameEn || '-'),
  },
  {
    accessorKey: 'typeCode',
    id: 'typeCode',
    size: 160,
    meta: { title: $t('page.system.dict.typeCode') },
    header: () => $t('page.system.dict.typeCode'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-mono text-xs' },
        row.original.typeCode || '-',
      ),
  },
  {
    accessorKey: 'status',
    id: 'status',
    size: 90,
    meta: { title: $t('page.system.dict.status') },
    header: () => $t('page.system.dict.status'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: statusTone(row.original.status) }, () =>
        getStatusText(row.original.status),
      ),
  },
  actionsColumn<SystemDictTypeApi.DictType>(150),
]);

const typeTable = useServerDataTable<
  SystemDictTypeApi.DictType,
  SystemDictTypeApi.QueryParams
>({
  columns: typeColumns,
  fetchPage: async ({ pageNo, pageSize }) => {
    const advancedQuery =
      typeQueryMode.value === 'advanced'
        ? normalizeAdvancedQuery(
            typeFilter.advancedQuery,
            typeAdvancedQueryFields.value,
          )
        : undefined;
    const result = await pageDictTypes({
      ...(advancedQuery ? { advancedQuery } : {}),
      name: typeFilter.nameZhCn || undefined,
      pageNo,
      pageSize,
    } as SystemDictTypeApi.QueryParams);
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  getRowId: (row) => String(row.dictTypeId),
  pageSize: 20,
});

const typeCheckedIds = computed<SystemDictTypeApi.Id[]>(() =>
  typeTable.selectedRows.value
    .map((row) => row.dictTypeId)
    .filter((id): id is SystemDictTypeApi.Id => id !== undefined),
);

/** 点击行切换右侧字典项：操作按钮与勾选框不触发切换 */
function handleTypeRowClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  if (!target || target.closest('button, input, [role="checkbox"]')) {
    return;
  }
  const tr = target.closest('tr');
  // 表头也在同一个容器里，只有 tbody 的行才对应数据
  if (!tr || tr.parentElement?.tagName !== 'TBODY') return;
  const index = [...tr.parentElement.children].indexOf(tr);
  const row = typeTable.table.getRowModel().rows[index]?.original;
  if (row) handleTypeSelect(row);
}

function handleTypeSelect(row: SystemDictTypeApi.DictType) {
  if (row.dictTypeId === currentType.value?.dictTypeId) return;
  currentType.value = row;
  itemTable.clearSelection();
  // 切类型等同于重新查询：沿用已生效的筛选条件
  void itemTable.updateSearchParams({});
}

/** 点「搜索」：用当前查询条件重新查询 */
async function handleTypeSearch() {
  await typeTable.updateSearchParams({});
}

/** 清空查询条件并查询 */
async function handleTypeReset() {
  Object.assign(typeFilter, createDefaultTypeFilter());
  await typeTable.reset();
}

function handleAddType() {
  typeFormRef.value?.open();
}

function handleEditType(row: SystemDictTypeApi.DictType) {
  if (row.dictTypeId === undefined) return;
  typeFormRef.value?.open(row.dictTypeId);
}

async function handleDeleteType(row: SystemDictTypeApi.DictType) {
  if (row.dictTypeId === undefined) return;
  const confirmed = await confirm({
    title: $t('page.system.dict.deleteTypeConfirm'),
    danger: true,
  });
  if (!confirmed) return;
  await deleteDictType(row.dictTypeId);
  await refreshDictData();
  message.success($t('page.system.dict.deleteSuccess'));
  void typeTable.refresh();
  if (currentType.value?.dictTypeId === row.dictTypeId) {
    currentType.value = null;
    void itemTable.refresh();
  }
}

async function handleBatchDeleteType() {
  if (typeCheckedIds.value.length === 0) {
    message.warning($t('page.system.dict.selectTypeWarning'));
    return;
  }
  const confirmed = await confirm({
    title: $t('page.system.dict.deleteBatchTypeConfirm'),
    danger: true,
  });
  if (!confirmed) return;
  const deletingIds = [...typeCheckedIds.value];
  await batchDeleteDictType(deletingIds);
  await refreshDictData();
  message.success($t('page.system.dict.deleteSuccess'));
  typeTable.clearSelection();
  void typeTable.refresh();
  const currentId = currentType.value?.dictTypeId;
  if (currentId && deletingIds.includes(currentId)) {
    currentType.value = null;
    void itemTable.refresh();
  }
}

async function handleTypeSuccess() {
  await refreshDictData();
  const currentId = currentType.value?.dictTypeId;
  if (currentId !== undefined) {
    currentType.value = await getDictType(currentId);
    itemTable.clearSelection();
    void itemTable.refresh();
  }
  void typeTable.refresh();
}

function buildTypeRowActions(row: SystemDictTypeApi.DictType): RowAction[] {
  return [
    {
      hidden: !hasAccessByCodes([
        dictTypePermissionCodes.update,
        dictTypePermissionCodes.find,
      ]),
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.dict.edit'),
      onClick: () => handleEditType(row),
    },
    {
      danger: true,
      hidden: !hasAccessByCodes([dictTypePermissionCodes.delete]),
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.dict.delete'),
      onClick: () => void handleDeleteType(row),
    },
  ];
}

// ========== Item table ==========

const itemColumns = computed<AppColumnDef<SystemDictItemApi.DictItem>[]>(() => [
  selectionColumn<SystemDictItemApi.DictItem>(),
  {
    accessorKey: 'labelZhCn',
    id: 'labelZhCn',
    size: 120,
    meta: { title: $t('page.system.dict.labelZhCn') },
    header: () => $t('page.system.dict.labelZhCn'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-medium text-foreground' },
        row.original.labelZhCn || '-',
      ),
  },
  {
    accessorKey: 'labelEn',
    id: 'labelEn',
    size: 120,
    meta: { title: $t('page.system.dict.labelEn') },
    header: () => $t('page.system.dict.labelEn'),
    cell: ({ row }) =>
      h('span', { class: 'truncate' }, row.original.labelEn || '-'),
  },
  {
    accessorKey: 'value',
    id: 'value',
    size: 120,
    meta: { title: $t('page.system.dict.value') },
    header: () => $t('page.system.dict.value'),
    cell: ({ row }) =>
      h(
        'span',
        { class: 'truncate font-mono text-xs' },
        row.original.value || '-',
      ),
  },
  {
    accessorKey: 'tagType',
    id: 'tagType',
    size: 100,
    meta: { title: $t('page.system.dict.tagType') },
    header: () => $t('page.system.dict.tagType'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: tagTypeTone(row.original.tagType) }, () =>
        getTagTypeText(row.original.tagType),
      ),
  },
  {
    accessorKey: 'colorType',
    id: 'colorType',
    size: 100,
    meta: { title: $t('page.system.dict.colorType') },
    header: () => $t('page.system.dict.colorType'),
    // 颜色类型本身就是色值，展示为色块 + 文本，比再套一个同色标签直观
    cell: ({ row }) => {
      const color = row.original.colorType;
      return h('div', { class: 'flex min-w-0 items-center gap-1.5' }, [
        h('span', {
          class: 'size-3 shrink-0 rounded-full border border-border',
          style: color ? { backgroundColor: color } : undefined,
        }),
        h(
          'span',
          { class: 'truncate font-mono text-xs' },
          getColorTypeText(color),
        ),
      ]);
    },
  },
  {
    accessorKey: 'sort',
    id: 'sort',
    size: 80,
    meta: { title: $t('page.system.dict.sort') },
    header: () => $t('page.system.dict.sort'),
    cell: ({ row }) =>
      h('span', { class: 'tabular-nums' }, String(row.original.sort ?? 0)),
  },
  {
    accessorKey: 'status',
    id: 'status',
    size: 90,
    meta: { title: $t('page.system.dict.status') },
    header: () => $t('page.system.dict.status'),
    cell: ({ row }) =>
      h(StatusBadge, { tone: statusTone(row.original.status) }, () =>
        getStatusText(row.original.status),
      ),
  },
  actionsColumn<SystemDictItemApi.DictItem>(150),
]);

const itemTable = useServerDataTable<
  SystemDictItemApi.DictItem,
  SystemDictItemApi.QueryParams
>({
  columns: itemColumns,
  // dictTypeId 在查询时从 currentType 取，切换类型后由 updateSearchParams 触发重查
  fetchPage: async ({ pageNo, pageSize }) => {
    if (!currentType.value?.dictTypeId) {
      return { records: [], total: 0 };
    }
    const advancedQuery =
      itemQueryMode.value === 'advanced'
        ? normalizeAdvancedQuery(
            itemFilter.advancedQuery,
            itemAdvancedQueryFields.value,
          )
        : undefined;
    const result = await pageDictItems({
      ...(advancedQuery ? { advancedQuery } : {}),
      label: itemFilter.label || undefined,
      dictTypeId: currentType.value.dictTypeId,
      pageNo,
      pageSize,
    } as SystemDictItemApi.QueryParams);
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  getRowId: (row) => String(row.dictItemId),
  pageSize: 20,
});

const itemCheckedIds = computed<SystemDictItemApi.Id[]>(() =>
  itemTable.selectedRows.value
    .map((row) => row.dictItemId)
    .filter((id): id is SystemDictItemApi.Id => id !== undefined),
);

/** 点「搜索」：用当前查询条件重新查询 */
async function handleItemSearch() {
  await itemTable.updateSearchParams({});
}

/** 清空查询条件并查询 */
async function handleItemReset() {
  Object.assign(itemFilter, createDefaultItemFilter());
  await itemTable.reset();
}

function handleAddItem() {
  if (!currentType.value) {
    message.warning($t('page.system.dict.selectTypeFirst'));
    return;
  }
  if (isCurrentTypeDisabled.value) {
    message.warning($t('page.system.dict.typeDisabledActionBlocked'));
    return;
  }
  dataFormRef.value?.open();
}

function handleEditItem(row: SystemDictItemApi.DictItem) {
  if (isCurrentTypeDisabled.value) {
    message.warning($t('page.system.dict.typeDisabledActionBlocked'));
    return;
  }
  if (row.dictItemId === undefined) return;
  dataFormRef.value?.open(row.dictItemId);
}

async function handleDeleteItem(row: SystemDictItemApi.DictItem) {
  if (row.dictItemId === undefined) return;
  const confirmed = await confirm({
    title: $t('page.system.dict.deleteItemConfirm'),
    danger: true,
  });
  if (!confirmed) return;
  await deleteDictItem(row.dictItemId);
  await refreshDictData(
    currentType.value?.typeCode ? [currentType.value.typeCode] : [],
  );
  message.success($t('page.system.dict.deleteSuccess'));
  void itemTable.refresh();
}

async function handleBatchDeleteItem() {
  if (itemCheckedIds.value.length === 0) {
    message.warning($t('page.system.dict.selectItemWarning'));
    return;
  }
  const confirmed = await confirm({
    title: $t('page.system.dict.deleteBatchItemConfirm'),
    danger: true,
  });
  if (!confirmed) return;
  await batchDeleteDictItem(itemCheckedIds.value);
  await refreshDictData(
    currentType.value?.typeCode ? [currentType.value.typeCode] : [],
  );
  message.success($t('page.system.dict.deleteSuccess'));
  itemTable.clearSelection();
  void itemTable.refresh();
}

async function handleRefreshCache() {
  refreshCacheLoading.value = true;
  try {
    await refreshDictItemCache();
    clearDictCache();
    await refreshDictData();
    message.success($t('page.system.dict.refreshCacheSuccess'));
    void typeTable.refresh();
    if (currentType.value) {
      void itemTable.refresh();
    }
  } finally {
    refreshCacheLoading.value = false;
  }
}

async function handleItemSuccess() {
  await refreshDictData(
    currentType.value?.typeCode ? [currentType.value.typeCode] : [],
  );
  void itemTable.refresh();
}

function buildItemRowActions(row: SystemDictItemApi.DictItem): RowAction[] {
  return [
    {
      hidden:
        isCurrentTypeDisabled.value ||
        !hasAccessByCodes([
          dictItemPermissionCodes.update,
          dictItemPermissionCodes.find,
        ]),
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.dict.edit'),
      onClick: () => handleEditItem(row),
    },
    {
      danger: true,
      hidden:
        isCurrentTypeDisabled.value ||
        !hasAccessByCodes([dictItemPermissionCodes.delete]),
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.dict.delete'),
      onClick: () => void handleDeleteItem(row),
    },
  ];
}

// 首屏仅使用状态字典；维护任意字典类型后的 refreshDictData() 仍需全量同步。
void (async function bootstrap() {
  void ensureDictsLoaded(['common_status']);
  // 两张表共用页面：类型先加载好，右侧字典项才拿得到默认类型
  await typeTable.refresh();
})();
</script>

<template>
  <ColPage
    auto-content-height
    content-class="!overflow-hidden"
    :left-width="38"
    :right-width="62"
    :left-min-width="28"
    :left-max-width="55"
    split-handle
  >
    <TypeForm ref="typeFormRef" @success="handleTypeSuccess" />
    <DataForm
      ref="dataFormRef"
      :current-type="currentType"
      @success="handleItemSuccess"
    />

    <template #left>
      <DataTableView
        v-model:advanced-query="typeFilter.advancedQuery"
        v-model:query-mode="typeQueryMode"
        :advanced-query-fields="typeAdvancedQueryFields"
        :basic-query-fields="typeBasicQueryFields"
        :loading="typeTable.loading.value"
        :page-key="DICT_TYPE_PAGE_KEY"
        :table="typeTable.table"
        :total="typeTable.total.value"
        empty-text="暂无字典类型"
        filter-title="字典类型"
        :show-fullscreen="false"
        @body-click="handleTypeRowClick"
        @refresh="typeTable.refresh"
        @reset="handleTypeReset"
        @search="handleTypeSearch"
      >
        <DataTableFilterField :label="$t('page.system.dict.typeNameZhCn')">
          <Input
            v-model="typeFilter.nameZhCn"
            :placeholder="$t('page.system.dict.typeNameZhCnPlaceholder')"
          />
        </DataTableFilterField>

        <template #toolbar-actions>
          <TableAction
            :actions="[
              {
                label: $t('page.system.dict.addType'),
                type: 'primary',
                icon: ACTION_ICON.ADD,
                auth: [dictTypePermissionCodes.add],
                onClick: handleAddType,
              },
              {
                label: $t('page.system.dict.batchDelete'),
                type: 'primary',
                danger: true,
                disabled: isEmpty(typeCheckedIds),
                icon: ACTION_ICON.DELETE,
                auth: [dictTypePermissionCodes.batchDelete],
                onClick: handleBatchDeleteType,
              },
            ]"
          />
        </template>
        <template #actions="{ row }">
          <DataTableRowActions :actions="buildTypeRowActions(row)" />
        </template>
      </DataTableView>
    </template>

    <DataTableView
      v-model:advanced-query="itemFilter.advancedQuery"
      v-model:query-mode="itemQueryMode"
      :advanced-query-fields="itemAdvancedQueryFields"
      :basic-query-fields="itemBasicQueryFields"
      :loading="itemTable.loading.value"
      :page-key="DICT_ITEM_PAGE_KEY"
      :table="itemTable.table"
      :total="itemTable.total.value"
      :empty-text="
        currentType ? '暂无数据' : $t('page.system.dict.selectTypeEmpty')
      "
      filter-title="字典项"
      :show-fullscreen="false"
      @refresh="itemTable.refresh"
      @reset="handleItemReset"
      @search="handleItemSearch"
    >
      <template #filter-header>
        <div class="min-w-0">
          <h2 class="truncate text-sm font-semibold text-foreground">
            {{ $t('page.system.dict.itemPanelTitle') }}
          </h2>
          <p
            v-if="currentTypeName"
            class="mt-0.5 truncate text-xs text-muted-foreground"
          >
            {{ currentTypeName }} / {{ currentType?.typeCode }}
          </p>
        </div>
      </template>

      <DataTableFilterField :label="$t('page.system.dict.label')">
        <Input
          v-model="itemFilter.label"
          :placeholder="$t('page.system.dict.labelPlaceholder')"
        />
      </DataTableFilterField>

      <template #toolbar-actions>
        <TableAction
          :actions="[
            {
              label: $t('page.system.dict.refreshCache'),
              type: 'default',
              disabled: refreshCacheLoading,
              auth: [dictItemPermissionCodes.update],
              onClick: handleRefreshCache,
            },
            {
              label: $t('page.system.dict.addItem'),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              disabled: !currentType,
              auth: [dictItemPermissionCodes.add],
              onClick: handleAddItem,
            },
            {
              label: $t('page.system.dict.batchDelete'),
              type: 'primary',
              danger: true,
              disabled: !currentType || isEmpty(itemCheckedIds),
              icon: ACTION_ICON.DELETE,
              auth: [dictItemPermissionCodes.batchDelete],
              onClick: handleBatchDeleteItem,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <DataTableRowActions :actions="buildItemRowActions(row)" />
      </template>
    </DataTableView>
  </ColPage>
</template>
