<script setup lang="ts">
import { computed, ref } from 'vue';

import { SidebarRail, useSidebar } from '@panda-core/shadcn-ui';

import { useSidebarDrag } from '../../hooks/use-sidebar-drag';

/**
 * shadcn Sidebar 的拖拽调宽把手。
 * shadcn 的 SidebarRail 只负责点击折叠，这里在它上面叠加拖拽：
 * 拖动宽度 -> emit update:width，交给 preferences.sidebar.width 持久化。
 */
interface Props {
  /** 当前展开宽度 */
  width: number;
  /** 折叠后的图标栏宽度 */
  collapseWidth: number;
  min?: number;
  max?: number;
  draggable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  draggable: true,
  max: 360,
  min: 160,
});

const emit = defineEmits<{ 'update:width': [value: number] }>();

const railRef = ref<InstanceType<typeof SidebarRail> | null>(null);
const { isMobile, state, toggleSidebar } = useSidebar();
const { startDrag, endDrag } = useSidebarDrag();

const isCollapsed = computed(() => state.value === 'collapsed');

/** 组件的根节点（button），用于作为拖拽把手 */
function resolveRailElement(): HTMLElement | null {
  const instance = railRef.value as any;
  if (!instance) {
    return null;
  }
  return (instance.$el as HTMLElement) ?? null;
}

/** 拖拽目标就是侧栏卡片本身，从 rail 向上找 data-slot="sidebar" */
function resolveTarget(): HTMLElement | null {
  return resolveRailElement()?.closest<HTMLElement>('[data-slot="sidebar"]') ?? null;
}

function handleMouseDown(event: MouseEvent) {
  if (!props.draggable || isCollapsed.value || isMobile.value) {
    return;
  }

  const target = resolveTarget();
  const rail = resolveRailElement();
  if (!target || !rail) {
    return;
  }

  startDrag(
    event,
    { max: props.max, min: props.min },
    { dragBar: rail, target },
    (newWidth: number) => emit('update:width', newWidth),
  );
}

function handleClick() {
  // 折叠态点击展开；展开态交给拖拽，只有双击才折叠，避免误触
  if (isCollapsed.value) {
    toggleSidebar();
  }
}

function handleDoubleClick() {
  if (!isCollapsed.value) {
    toggleSidebar();
  }
}
</script>

<template>
  <SidebarRail
    ref="railRef"
    class="panda-shell__rail"
    :class="{ 'cursor-col-resize': draggable && !isCollapsed }"
    @click="handleClick"
    @dblclick="handleDoubleClick"
    @mouseup="endDrag"
    @mousedown="handleMouseDown"
  />
</template>

<style>
.panda-shell__rail {
  cursor: default;
}
</style>
