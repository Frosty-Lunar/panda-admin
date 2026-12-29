<script lang="ts" setup>
import type { SystemMenuApi } from '#/api/system/menu';
import type { RowAction } from '#/components/data-table';

import { computed, nextTick, ref } from 'vue';

import { useAccess } from '@panda/access';
import { Page, usePandaDrawer } from '@panda/common-ui';
import { handleTree } from '@panda/utils';

import {
  ChevronsDownUp,
  ChevronsUpDown,
  Plus,
  SquarePen,
  Trash2,
  Waypoints,
} from '@panda-core/icons';
import { Button, Input, message } from '@panda-core/shadcn-ui';

import {
  deleteSystemMenu,
  findSystemMenu,
  querySystemMenu,
  updateSystemMenu,
} from '#/api/system/menu';
import {
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  useDataTable,
} from '#/components/data-table';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';
import { refreshAccessState } from '#/router/refresh-access';
import { ensureDictsLoaded } from '#/utils/dict';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import {
  buildMenuTreeOptions,
  MENU_DICT_TYPES,
  MENU_TYPE_BUTTON,
  MENU_TYPE_DIR,
  MENU_TYPE_MENU,
} from './data';
import MenuForm from './modules/form.vue';
import { useMenuColumns } from './table-columns';

const { hasAccessByCodes, hasAllAccessByCodes } = useAccess();
const PC = SYSTEM_PERMISSION_CODES.menu;

const canAddMenu = computed(() => hasAccessByCodes([PC.add]));
const canEditMenu = computed(() => hasAllAccessByCodes([PC.update, PC.find]));
const canDeleteMenu = computed(() => hasAccessByCodes([PC.delete]));

const [FormDrawer, formDrawerApi] = usePandaDrawer({
  connectedComponent: MenuForm,
  destroyOnClose: true,
});

/** 页面数据：一次拉全量后在前端组树，与参考站一致（不分页） */
const rows = ref<SystemMenuApi.SystemMenu[]>([]);
const loading = ref(false);
const keyword = ref('');
const MENU_PAGE_KEY = 'system-menu';

const basicQueryFields = computed(() => [
  { key: 'name', label: $t('page.system.menu.name'), defaultVisible: true },
]);

function normalizeTreeData(list: SystemMenuApi.SystemMenu[]) {
  return handleTree(list, {
    children: 'children',
    id: 'id',
    parentId: 'parentId',
  });
}

async function loadData() {
  loading.value = true;
  try {
    const list = await querySystemMenu({
      name: keyword.value || undefined,
    });
    rows.value = normalizeTreeData(list);
  } finally {
    loading.value = false;
  }
}

async function handleMenuSearch() {
  await loadData();
}

async function handleMenuReset() {
  keyword.value = '';
  await loadData();
}

async function refresh() {
  await loadData();
  await syncExpandState();
}

const tableState = useDataTable<SystemMenuApi.SystemMenu>({
  columns: computed(() => useMenuColumns()),
  data: rows,
  enableExpanding: true,
  getRowId: (row) => String(row.id),
  getSubRows: (row: SystemMenuApi.SystemMenu) =>
    (row.children ?? []) as SystemMenuApi.SystemMenu[],
  enableRowSelection: false,
});

const { table } = tableState;

/** 含子节点的总行数，分页条显示「共 N 条」用 */
const totalRows = computed(() =>
  rows.value.reduce(
    (sum, row) =>
      sum +
      1 +
      (Array.isArray(row.children) ? (row.children as any[]).length : 0),
    0,
  ),
);

/** 树形展开状态，用于「展开/收起全部」 */
const expandAll = ref(false);

async function syncExpandState() {
  await nextTick();
  table.toggleAllRowsExpanded(expandAll.value);
}

async function toggleExpandAll() {
  expandAll.value = !expandAll.value;
  await syncExpandState();
}

/** 抽屉里要用到「上级菜单」下拉，保持全量树选项 */
const treeOptions = ref<any[]>([]);

async function loadTreeOptions() {
  const list = await querySystemMenu();
  treeOptions.value = buildMenuTreeOptions(normalizeTreeData(list));
}

async function openFormDrawer(data: Record<string, any>) {
  await ensureDictsLoaded(MENU_DICT_TYPES);
  if (treeOptions.value.length === 0) {
    await loadTreeOptions();
  }
  formDrawerApi.setData({ ...data, treeOptions: treeOptions.value }).open();
}

async function handleCreate(parentId: SystemMenuApi.Id = 0, type?: number) {
  await openFormDrawer({ parentId, treeOptions: treeOptions.value, type });
}

async function handleEdit(row: SystemMenuApi.SystemMenu) {
  if (!row.id) return;
  await openFormDrawer({ id: row.id, treeOptions: treeOptions.value });
}

async function handleDelete(row: SystemMenuApi.SystemMenu) {
  if (!row.id) return;
  const confirmed = await confirm({
    title: $t('page.system.menu.deleteConfirm'),
    danger: true,
  });
  if (!confirmed) return;
  await deleteSystemMenu(row.id);
  await refreshAccessState();
  message.success($t('page.system.menu.deleteSuccess'));
  await refresh();
}

/**
 * 启用/停用：更新接口按整体覆盖处理，先取详情再只改状态，
 * 避免其余字段被清空。
 */
async function handleToggleStatus(row: SystemMenuApi.SystemMenu) {
  if (!row.id) return;
  const nextStatus = row.status === 0 ? 1 : 0;
  const detail = await findSystemMenu(row.id);
  await updateSystemMenu({
    ...detail,
    id: row.id,
    parentId: detail.parentId ?? 0,
    name: detail.name ?? '',
    type: detail.type ?? MENU_TYPE_MENU,
    sort: detail.sort ?? 0,
    status: nextStatus,
  });
  await refreshAccessState();
  message.success(
    nextStatus === 0
      ? $t('page.system.menu.enableSuccess')
      : $t('page.system.menu.disableSuccess'),
  );
  await refresh();
}

/** 行操作：与参考站一致，四个图标按钮「新增下级 / 编辑 / 状态 / 删除」 */
function buildRowActions(row: SystemMenuApi.SystemMenu): RowAction[] {
  const enabled = row.status === 0;
  return [
    {
      hidden: !canAddMenu.value || row.type === MENU_TYPE_BUTTON,
      icon: Waypoints,
      key: 'addChild',
      label: $t('page.system.menu.addChild'),
      onClick: () =>
        void handleCreate(
          row.id ?? 0,
          row.type === MENU_TYPE_DIR ? MENU_TYPE_MENU : MENU_TYPE_BUTTON,
        ),
    },
    {
      hidden: !canEditMenu.value,
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.menu.edit'),
      onClick: () => void handleEdit(row),
    },
    {
      hidden: !canEditMenu.value,
      icon: enabled ? ChevronsDownUp : ChevronsUpDown,
      key: 'status',
      label: enabled ? '停用' : '启用',
      onClick: () => void handleToggleStatus(row),
      overflow: true,
    },
    {
      danger: true,
      hidden: !canDeleteMenu.value,
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.menu.delete'),
      onClick: () => void handleDelete(row),
    },
  ];
}

async function bootstrap() {
  await ensureDictsLoaded(MENU_DICT_TYPES);
  await loadData();
  await syncExpandState();
}

void bootstrap();
</script>

<template>
  <Page auto-content-height>
    <FormDrawer @success="refresh" />

    <DataTableView
      :basic-query-fields="basicQueryFields"
      :loading="loading"
      :page-key="MENU_PAGE_KEY"
      :table="table"
      :total="totalRows"
      empty-text="暂无菜单"
      @refresh="refresh"
      @reset="handleMenuReset"
      @search="handleMenuSearch"
    >
      <DataTableFilterField
        :label="$t('page.system.menu.name')"
        query-key="name"
      >
        <Input
          v-model="keyword"
          :placeholder="$t('page.system.menu.namePlaceholder')"
        />
      </DataTableFilterField>

      <template #toolbar-actions>
        <Button size="sm" type="button" @click="handleCreate()">
          <Plus class="size-4" />
          新增一级菜单
        </Button>
      </template>

      <template #tools>
        <Button
          class="size-8 text-muted-foreground"
          size="icon"
          :title="expandAll ? '收起全部' : '展开全部'"
          type="button"
          variant="ghost"
          @click="toggleExpandAll"
        >
          <ChevronsDownUp v-if="expandAll" />
          <ChevronsUpDown v-else />
        </Button>
      </template>

      <template #actions="{ row }">
        <DataTableRowActions :actions="buildRowActions(row)" />
      </template>
    </DataTableView>
  </Page>
</template>
