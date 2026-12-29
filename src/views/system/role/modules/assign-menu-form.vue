<script lang="ts" setup>
import type { SystemMenuApi } from '#/api/system/menu';
import type { SystemRoleApi } from '#/api/system/role';
import type { AppColumnDef } from '#/components/data-table';

import { computed, h, nextTick, ref } from 'vue';

import { usePandaDrawer } from '@panda/common-ui';
import { handleTree } from '@panda/utils';

import { ChevronRight } from '@panda-core/icons';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Field,
  FieldLabel,
  message,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import { querySystemMenu } from '#/api/system/menu';
import { assignRoleMenu, queryRoleMenus } from '#/api/system/permission';
import {
  CRUD_FORM_DRAWER_WIDE_CLASS,
  DataTableBody,
  StatusBadge,
  useDataTable,
} from '#/components/data-table';
import { $t } from '#/locales';
import { refreshAccessState } from '#/router/refresh-access';
import {
  getMenuTypeText,
  MENU_TYPE_BUTTON,
  MENU_TYPE_DIR,
} from '#/views/system/menu/data';

const emit = defineEmits<{ success: [] }>();

type TreeNode = SystemMenuApi.SystemMenu & { children: TreeNode[] };

const loading = ref(false);
const roleData = ref<null | SystemRoleApi.Role>(null);
const menuTree = ref<TreeNode[]>([]);

/**
 * 勾选集合：键统一转成字符串比较（后端 id 可能是数字），
 * 提交时再还原成原始 id，避免类型漂移。
 */
const checkedKeys = ref<Set<string>>(new Set());
/** 字符串键 -> 原始 id，提交时按此还原 */
const idByKey = ref<Map<string, SystemMenuApi.Id>>(new Map());
/** 子键 -> 父键，用于勾选时的祖先联动 */
const parentKeyOf = ref<Map<string, string>>(new Map());

const expandAll = ref(false);
const selectAll = ref(false);

const allKeys = computed(() => [...idByKey.value.keys()]);
const checkedCount = computed(() => checkedKeys.value.size);
const checkedSummary = computed(() =>
  $t('page.system.role.checkedSummary', { count: checkedCount.value }),
);

function normalizeTreeNode(node: SystemMenuApi.SystemMenu): TreeNode {
  return {
    ...node,
    children: (node.children ?? []).map((item) => normalizeTreeNode(item)),
  };
}

/** 建立 键 -> 原始 id 与 子键 -> 父键 两张索引，联动都基于它们 */
function indexTree(list: TreeNode[], parentKey?: string) {
  const ids = new Map<string, SystemMenuApi.Id>();
  const parents = new Map<string, string>();
  const walk = (nodes: TreeNode[], parent?: string) => {
    for (const node of nodes) {
      if (node.id === undefined) continue;
      const key = String(node.id);
      ids.set(key, node.id);
      if (parent !== undefined) parents.set(key, parent);
      walk(node.children, key);
    }
  };
  walk(list, parentKey);
  return { ids, parents };
}

function subtreeKeys(node: TreeNode): string[] {
  const keys: string[] = [];
  const walk = (current: TreeNode) => {
    if (current.id !== undefined) keys.push(String(current.id));
    current.children.forEach(walk);
  };
  walk(node);
  return keys;
}

function isChecked(node: TreeNode) {
  return node.id !== undefined && checkedKeys.value.has(String(node.id));
}

/** 自身未勾选但有后代勾选：显示半选，与 antd 的父子联动表现一致 */
function isIndeterminate(node: TreeNode) {
  if (node.id === undefined || isChecked(node)) return false;
  if (node.children.length === 0) return false;
  return subtreeKeys(node).some(
    (key) => key !== String(node.id) && checkedKeys.value.has(key),
  );
}

/** 子键 -> 父键的索引摊平成「父键 -> 直属子键」，联动时反复用 */
const childrenByKey = computed(() => {
  const map = new Map<string, string[]>();
  for (const [childKey, parentKey] of parentKeyOf.value) {
    const list = map.get(parentKey) ?? [];
    list.push(childKey);
    map.set(parentKey, list);
  }
  return map;
});

const rootKeys = computed(() => {
  const childSet = new Set(parentKeyOf.value.keys());
  return [...idByKey.value.keys()].filter((key) => !childSet.has(key));
});

/**
 * 祖先勾选状态由后代推导：直属子节点全部勾选时父节点自动勾选，
 * 否则取消——与 antd 树形表格 checkStrictly=false 的父子联动一致。
 */
function syncAncestors(keys: Set<string>) {
  const walk = (parentKey: string): boolean => {
    const children = childrenByKey.value.get(parentKey);
    if (!children?.length) {
      return keys.has(parentKey);
    }
    let allChecked = true;
    for (const childKey of children) {
      if (!walk(childKey)) allChecked = false;
    }
    if (allChecked) {
      keys.add(parentKey);
    } else {
      keys.delete(parentKey);
    }
    return allChecked;
  };
  for (const key of rootKeys.value) walk(key);
}

/** 勾选父节点时连带整棵子树；回填已保存的父节点也按同样规则向下展开 */
function expandDescendants(keys: Set<string>) {
  const walk = (node: TreeNode) => {
    if (node.id === undefined) return;
    const key = String(node.id);
    if (keys.has(key)) {
      for (const childKey of subtreeKeys(node)) keys.add(childKey);
    }
    node.children.forEach(walk);
  };
  menuTree.value.forEach(walk);
}

function applyChecked(next: Set<string>) {
  checkedKeys.value = next;
  selectAll.value =
    allKeys.value.length > 0 && next.size === allKeys.value.length;
}

/** 全选框：`selectAll` 是派生值，不能直接取反，否则半选时会被反成空集 */
function toggleSelectAll() {
  applyChecked(selectAll.value ? new Set() : new Set(allKeys.value));
}

/** 勾选/取消一个节点：连带整个子树，再向上修正祖先 */
function toggleNode(node: TreeNode, checked: boolean) {
  const next = new Set(checkedKeys.value);
  for (const key of subtreeKeys(node)) {
    if (checked) next.add(key);
    else next.delete(key);
  }
  syncAncestors(next);
  applyChecked(next);
}

function toggleExpandAll() {
  expandAll.value = !expandAll.value;
  table.toggleAllRowsExpanded(expandAll.value);
}

async function fetchData(roleId: number | string) {
  loading.value = true;
  try {
    const [menus, selected] = await Promise.all([
      querySystemMenu(),
      queryRoleMenus(roleId),
    ]);
    const tree = handleTree(menus, {
      children: 'children',
      id: 'id',
      parentId: 'parentId',
    }).map((item: SystemMenuApi.SystemMenu) => normalizeTreeNode(item));
    menuTree.value = tree;
    const { ids, parents } = indexTree(tree);
    idByKey.value = ids;
    parentKeyOf.value = parents;
    // 回填时：先按已保存的父节点向下展开，再按后代补全祖先
    const initial = new Set(
      (selected ?? []).filter((id) => ids.has(String(id))).map(String),
    );
    expandDescendants(initial);
    syncAncestors(initial);
    applyChecked(initial);
    expandAll.value = false;
    await nextTick();
    table.toggleAllRowsExpanded(false);
  } finally {
    loading.value = false;
  }
}

function resetState() {
  roleData.value = null;
  menuTree.value = [];
  checkedKeys.value = new Set();
  idByKey.value = new Map();
  parentKeyOf.value = new Map();
  expandAll.value = false;
  selectAll.value = false;
  loading.value = false;
}

const columns = computed<AppColumnDef<TreeNode>[]>(() => [
  {
    id: 'select',
    size: 44,
    enableHiding: false,
    enableSorting: false,
    meta: { kind: 'selection' as const, hideable: false, title: '' },
    header: () => h('span'),
    cell: ({ row }: any) => {
      const node = row.original as TreeNode;
      const indeterminate = isIndeterminate(node);
      // reka 的 Checkbox 没有 checked prop，'indeterminate' 是 modelValue 的合法取值
      return h(
        Checkbox,
        {
          'aria-label': `选择 ${node.titleZhCn ?? node.name ?? ''}`,
          modelValue: indeterminate ? 'indeterminate' : isChecked(node),
          'onUpdate:modelValue': (value: 'indeterminate' | boolean) =>
            toggleNode(node, !!value),
        },
        // 默认指示器是打勾，半选时换成横杠
        indeterminate
          ? {
              default: () =>
                h('span', { class: 'h-0.5 w-2 rounded-full bg-current' }),
            }
          : undefined,
      );
    },
  },
  {
    id: 'title',
    size: 360,
    enableHiding: false,
    enableSorting: false,
    meta: { title: $t('page.system.menu.name') },
    header: () => $t('page.system.menu.name'),
    cell: ({ row }: any) => {
      const node = row.original as TreeNode;
      const depth = row.depth as number;
      const canExpand = node.children.length > 0;
      return h(
        'div',
        {
          class: 'flex min-w-0 items-center gap-1',
          style: { paddingLeft: `${depth * 16}px` },
        },
        [
          canExpand
            ? h(
                'button',
                {
                  'aria-label': row.getIsExpanded() ? '收起' : '展开',
                  class: cn(
                    'flex-center size-5 shrink-0 rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground',
                    row.getIsExpanded() && 'text-foreground',
                  ),
                  onClick: () => row.toggleExpanded(),
                  type: 'button',
                },
                [
                  h(ChevronRight, {
                    class: cn(
                      'size-3.5 transition-transform',
                      row.getIsExpanded() && 'rotate-90',
                    ),
                  }),
                ],
              )
            : h('span', { class: 'size-5 shrink-0' }),
          h(
            'span',
            {
              class: cn(
                'truncate',
                depth === 0
                  ? 'font-medium text-foreground'
                  : 'text-muted-foreground',
              ),
            },
            node.titleZhCn || node.titleEn || node.name || '-',
          ),
        ],
      );
    },
  },
  {
    accessorKey: 'type',
    id: 'type',
    size: 120,
    enableSorting: false,
    meta: { title: $t('page.system.menu.type') },
    header: () => $t('page.system.menu.type'),
    cell: ({ row }: any) => {
      const type = row.original.type as number | undefined;
      // 与菜单管理页同一套类型胶囊色
      let tone: 'info' | 'muted' | 'success' = 'muted';
      if (type === MENU_TYPE_DIR) {
        tone = 'info';
      } else if (type === MENU_TYPE_BUTTON) {
        tone = 'success';
      }
      return h(StatusBadge, { tone }, () => getMenuTypeText(type));
    },
  },
  {
    accessorKey: 'permission',
    id: 'permission',
    size: 260,
    enableSorting: false,
    meta: { title: $t('page.system.menu.permission') },
    header: () => $t('page.system.menu.permission'),
    cell: ({ row }: any) => {
      const permission = row.original.permission as string | undefined;
      return h(
        'span',
        {
          class: permission
            ? 'truncate font-mono text-xs text-muted-foreground'
            : 'text-muted-foreground',
        },
        permission || '-',
      );
    },
  },
]);

const tableState = useDataTable<TreeNode>({
  columns,
  data: menuTree,
  enableExpanding: true,
  enableRowSelection: false,
  getRowId: (row) => String(row.id),
  getSubRows: (row: TreeNode) => row.children,
});
const { table } = tableState;

const [Drawer, drawerApi] = usePandaDrawer<SystemRoleApi.Role>({
  async onConfirm() {
    const data = roleData.value;
    if (!data?.id) return;
    drawerApi.lock();
    try {
      await assignRoleMenu({
        roleId: data.id,
        // 提交时还原原始 id（数字保持数字），勾选集合里可能包含推导出的祖先
        menuIds: [...checkedKeys.value]
          .map((key) => idByKey.value.get(key))
          .filter((id): id is SystemMenuApi.Id => id !== undefined),
      });
      await refreshAccessState();
      await drawerApi.close();
      emit('success');
      message.success($t('page.system.role.assignSuccess'));
    } finally {
      drawerApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      resetState();
      return;
    }

    resetState();
    const data = drawerApi.getData();
    if (!data?.id) return;
    roleData.value = data;
    await fetchData(data.id);
  },
});
</script>

<template>
  <Drawer
    :title="$t('page.system.role.assignMenu')"
    :class="CRUD_FORM_DRAWER_WIDE_CLASS"
  >
    <div class="flex h-[calc(100vh-150px)] min-h-0 flex-col gap-4 pb-1">
      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border px-4 py-3"
      >
        <div class="min-w-0">
          <div class="truncate text-sm font-medium text-foreground">
            {{ roleData?.name || $t('page.system.role.assignMenu') }}
          </div>
          <div class="text-xs text-muted-foreground">{{ checkedSummary }}</div>
        </div>
        <div class="flex flex-wrap items-center gap-4">
          <Field class="w-auto gap-2" orientation="horizontal">
            <Checkbox
              id="role-menu-select-all"
              :model-value="selectAll"
              @update:model-value="toggleSelectAll"
            />
            <FieldLabel
              class="cursor-pointer font-normal"
              for="role-menu-select-all"
            >
              {{ $t('page.system.role.selectAll') }}
            </FieldLabel>
          </Field>
          <Field class="w-auto gap-2" orientation="horizontal">
            <Checkbox
              id="role-menu-expand-all"
              :model-value="expandAll"
              @update:model-value="toggleExpandAll"
            />
            <FieldLabel
              class="cursor-pointer font-normal"
              for="role-menu-expand-all"
            >
              {{ $t('page.system.role.expandAll') }}
            </FieldLabel>
          </Field>
        </div>
      </div>

      <Card class="min-h-0 flex-1 gap-3 py-4">
        <CardHeader class="px-4">
          <CardTitle class="text-sm">
            {{ $t('page.system.role.menuTreeTitle') }}
          </CardTitle>
          <p class="text-xs text-muted-foreground">
            {{ $t('page.system.role.menuSummary') }}
          </p>
        </CardHeader>
        <CardContent class="flex min-h-0 flex-1 flex-col px-4">
          <DataTableBody
            :loading="loading"
            :table="table"
            :empty-text="$t('page.system.menu.loadChildrenEmpty')"
          />
        </CardContent>
      </Card>
    </div>
  </Drawer>
</template>
