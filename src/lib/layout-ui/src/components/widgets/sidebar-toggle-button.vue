<script setup lang="ts">
import { computed } from 'vue';

import { IconifyIcon } from '@panda-core/icons';
import { Button, useSidebar } from '@panda-core/shadcn-ui';

/**
 * 顶栏的侧栏折叠按钮。
 * 直接使用 shadcn Sidebar 上下文：
 * - 移动端：驱动抽屉开合
 * - 桌面端：折叠为图标栏 / 展开（写回 preferences.sidebar.collapsed）
 *
 * 用原生 Button 而不是 PandaIconButton：后者根节点可能是 tooltip 包裹层，
 * data-* 属性会被吞掉，导致布局测试与外部定位选择器失效。
 */
const { isMobile, state, toggleSidebar } = useSidebar();

const isCollapsed = computed(() => state.value === 'collapsed');
</script>

<template>
  <Button
    v-if="isCollapsed || isMobile"
    aria-label="展开侧栏"
    class="my-0 mr-1 size-8 rounded-md"
    data-layout-action="toggle-sidebar"
    size="icon"
    variant="ghost"
    @click="toggleSidebar()"
  >
    <IconifyIcon icon="ep:expand" />
  </Button>
  <Button
    v-else
    aria-label="折叠侧栏"
    class="my-0 mr-1 size-8 rounded-md"
    data-layout-action="toggle-sidebar"
    size="icon"
    variant="ghost"
    @click="toggleSidebar()"
  >
    <IconifyIcon icon="ep:fold" />
  </Button>
</template>
