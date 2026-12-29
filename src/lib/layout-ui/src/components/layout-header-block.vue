<script setup lang="ts">
import type { ThemeModeType } from '@panda-core/typings';

import { computed } from 'vue';

import { IconifyIcon } from '@panda-core/icons';
import { Button } from '@panda-core/shadcn-ui';

import LayoutHeader from './layout-header.vue';
import LayoutTabbar from './layout-tabbar.vue';
import { SidebarToggleButton } from './widgets';

/**
 * 顶栏 + 页签栏的组合块。
 * 抽成独立组件是因为「顶栏占满宽度」开启时它要移到 SidebarProvider 外面，
 * 「顶栏在侧栏右侧」时它位于 SidebarInset 内部——两种位置共用这份模板。
 */
interface Props {
  headerEnable?: boolean;
  headerHeight: number;
  headerHidden?: boolean;
  headerShadow?: boolean;
  /** 顶栏主题 */
  headerTheme?: ThemeModeType;
  isHeaderHidden?: boolean;
  isMobile?: boolean;
  showToggleButton?: boolean;
  /**
   * context：按钮在 SidebarProvider 内部，直接用 useSidebar()
   * emit：按钮在 Provider 外部（顶栏占满宽度），由外层处理
   */
  toggleMode?: 'context' | 'emit';
  tabbarEnable?: boolean;
  tabbarHeight: number;
  /** 页签风格，segment 时页签条收进浅灰凹槽 */
  tabbarStyleType?: string;
  wrapperHeight: number;
  zIndex: number;
}

const props = withDefaults(defineProps<Props>(), {
  headerEnable: true,
  headerHidden: false,
  headerShadow: false,
  headerTheme: 'light',
  isHeaderHidden: false,
  isMobile: false,
  showToggleButton: false,
  toggleMode: 'context',
  tabbarEnable: true,
  tabbarStyleType: 'segment',
});

const emit = defineEmits<{ toggleSidebar: [] }>();

const style = computed(() => ({
  height: `${props.wrapperHeight}px`,
  transform: `translate3d(0, ${props.isHeaderHidden ? '-100%' : '0'}, 0)`,
}));
</script>

<template>
  <div
    data-layout-region="header"
    :class="{
      'shadow-[0_16px_24px_hsl(var(--background))]': headerShadow,
    }"
    :style="style"
    class="shrink-0 overflow-hidden transition-transform duration-150"
  >
    <LayoutHeader
      v-if="headerEnable"
      :full-width="true"
      :height="headerHeight"
      :is-mobile="isMobile"
      :logo-visible="false"
      :show="!headerHidden"
      :sidebar-width="0"
      :theme="headerTheme"
      width="100%"
      :z-index="zIndex"
    >
      <template #toggle-button>
        <template v-if="showToggleButton">
          <SidebarToggleButton v-if="toggleMode === 'context'" />
          <Button
            v-else
            aria-label="折叠侧栏"
            class="my-0 mr-1 size-8 rounded-md"
            data-layout-action="toggle-sidebar"
            size="icon"
            variant="ghost"
            @click="emit('toggleSidebar')"
          >
            <IconifyIcon icon="ep:fold" />
          </Button>
        </template>
      </template>

      <slot name="header" />
    </LayoutHeader>

    <LayoutTabbar
      v-if="tabbarEnable"
      :height="tabbarHeight"
      :style-type="tabbarStyleType"
    >
      <slot name="tabbar" />
    </LayoutTabbar>
  </div>
</template>
