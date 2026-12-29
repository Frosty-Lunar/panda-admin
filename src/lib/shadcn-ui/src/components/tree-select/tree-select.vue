<script lang="ts" setup>
import type { ClassType } from '@panda-core/typings';

import type {
  InternalTreeNode,
  PandaTreeSelectFieldNames,
  PandaTreeSelectNode,
  PandaTreeSelectValue,
} from './types';

import { computed, ref, watch } from 'vue';

import { CircleX } from '@panda-core/icons';
import { cn } from '@panda-core/shared/utils';

import { PandaPopover } from '../popover';
import { TreeNodeList } from './tree-node-list';

interface Props {
  /** 树数据，与 antd TreeSelect 同名，表单 schema 可直接复用 */
  treeData?: PandaTreeSelectNode[];
  /** 兼容 options 写法 */
  options?: PandaTreeSelectNode[];
  fieldNames?: PandaTreeSelectFieldNames;
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  class?: ClassType;
  /** 点击节点后是否收起弹层 */
  closeOnSelect?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  treeData: undefined,
  options: undefined,
  fieldNames: undefined,
  placeholder: '请选择',
  allowClear: false,
  disabled: false,
  closeOnSelect: true,
});

const modelValue = defineModel<PandaTreeSelectValue | undefined>();

const open = ref(false);
const expandedKeys = ref<Set<string>>(new Set());

const fields = computed<Required<PandaTreeSelectFieldNames>>(() => ({
  children: props.fieldNames?.children ?? 'children',
  disabled: props.fieldNames?.disabled ?? 'disabled',
  label: props.fieldNames?.label ?? 'label',
  value: props.fieldNames?.value ?? 'value',
}));

function normalize(
  nodes: PandaTreeSelectNode[],
  fieldNames: Required<PandaTreeSelectFieldNames>,
): InternalTreeNode[] {
  return nodes.map((node) => {
    const value = node[fieldNames.value] as PandaTreeSelectValue;
    const children = node[fieldNames.children] as
      | PandaTreeSelectNode[]
      | undefined;
    return {
      children: children?.length ? normalize(children, fieldNames) : [],
      disabled: !!node[fieldNames.disabled],
      key: String(value),
      label: String(node[fieldNames.label] ?? ''),
      raw: node,
      value,
    };
  });
}

const tree = computed(() =>
  normalize(props.treeData ?? props.options ?? [], fields.value),
);

function findNode(
  nodes: InternalTreeNode[],
  value?: PandaTreeSelectValue,
): InternalTreeNode | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  const target = String(value);
  for (const node of nodes) {
    if (node.key === target) {
      return node;
    }
    const matched = findNode(node.children, value);
    if (matched) {
      return matched;
    }
  }
  return undefined;
}

const selectedNode = computed(() => findNode(tree.value, modelValue.value));

const selectedKey = computed(() =>
  modelValue.value === undefined || modelValue.value === null
    ? undefined
    : String(modelValue.value),
);

function toggle(node: InternalTreeNode) {
  const next = new Set(expandedKeys.value);
  if (next.has(node.key)) {
    next.delete(node.key);
  } else {
    next.add(node.key);
  }
  expandedKeys.value = next;
}

function select(node: InternalTreeNode) {
  if (node.disabled) {
    return;
  }
  modelValue.value = node.value;
  if (props.closeOnSelect) {
    open.value = false;
  }
}

function clear() {
  modelValue.value = undefined;
}

/** 打开时展开选中项的祖先，否则用户看不到当前选中的节点 */
function revealSelected() {
  if (modelValue.value === undefined || modelValue.value === null) {
    return;
  }
  const target = String(modelValue.value);
  const next = new Set(expandedKeys.value);
  const walk = (nodes: InternalTreeNode[], ancestors: string[]): boolean => {
    for (const node of nodes) {
      if (node.key === target) {
        ancestors.forEach((key) => next.add(key));
        return true;
      }
      if (
        node.children.length > 0 &&
        walk(node.children, [...ancestors, node.key])
      ) {
        return true;
      }
    }
    return false;
  };
  if (walk(tree.value, [])) {
    expandedKeys.value = next;
  }
}

function handleOpenChange(value: boolean) {
  open.value = value;
  if (value) {
    revealSelected();
  }
}

watch(
  tree,
  (nodes) => {
    // 首次拿到数据时展开有子节点的顶层，避免弹层只有一行折叠项
    if (nodes.length === 0 || expandedKeys.value.size > 0) {
      return;
    }
    expandedKeys.value = new Set(
      nodes.filter((node) => node.children.length).map((node) => node.key),
    );
  },
  { immediate: true },
);
</script>

<template>
  <PandaPopover
    content-class="w-(--reka-popover-trigger-width) p-1"
    :content-props="{ align: 'start', sideOffset: 4 }"
    :open="open"
    trigger-class="w-full"
    @update:open="handleOpenChange"
  >
    <template #trigger>
      <button
        :aria-expanded="open"
        :class="
          cn(
            'border-input flex h-9 w-full items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none',
            'focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-3',
            'disabled:cursor-not-allowed disabled:opacity-50',
            props.class,
          )
        "
        :disabled="disabled"
        role="combobox"
        type="button"
      >
        <span
          :class="
            cn(
              'flex-auto truncate text-left',
              !selectedNode && 'text-muted-foreground',
            )
          "
        >
          {{ selectedNode ? selectedNode.label : placeholder }}
        </span>
        <span
          v-if="allowClear && selectedNode"
          :aria-label="`清空${placeholder}`"
          class="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center opacity-50 hover:opacity-100"
          role="button"
          tabindex="0"
          @click.stop.prevent="clear"
          @keydown.enter.prevent="clear"
          @keydown.space.prevent="clear"
        >
          <CircleX class="size-4" />
        </span>
      </button>
    </template>

    <TreeNodeList
      :expanded-keys="expandedKeys"
      :nodes="tree"
      :selected-key="selectedKey"
      @select="select"
      @toggle="toggle"
    />
  </PandaPopover>
</template>
