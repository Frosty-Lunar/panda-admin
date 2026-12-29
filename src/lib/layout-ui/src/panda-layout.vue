<script setup lang="ts">
import type { CSSProperties } from 'vue';

import type { PandaLayoutProps } from './panda-layout';

import { computed, ref, watch } from 'vue';

import {
  useLayoutFooterStyle,
  useLayoutHeaderStyle,
  useLayoutViewportHeight,
} from '@panda-core/composables';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
} from '@panda-core/shadcn-ui';
import {
  ELEMENT_ID_LAYOUT_SCROLL,
  ELEMENT_ID_MAIN_CONTENT,
} from '@panda-core/shared/constants';

import { useEventListener, useScroll } from '@vueuse/core';

import {
  LayoutContent,
  LayoutFooter,
  LayoutHeaderBlock,
} from './components';
import { SidebarRail } from './components/widgets';
import { resolveHeaderHiddenOnScroll } from './header-scroll-state';
import { useLayout } from './hooks/use-layout';

interface Props extends PandaLayoutProps {}

defineOptions({
  name: 'PandaLayout',
});

const props = withDefaults(defineProps<Props>(), {
  contentCompact: 'wide',
  contentCompactWidth: 1200,
  contentPadding: 0,
  contentPaddingBottom: 0,
  contentPaddingLeft: 0,
  contentPaddingRight: 0,
  contentPaddingTop: 0,
  footerEnable: false,
  footerFixed: true,
  footerHeight: 32,
  headerFullWidth: false,
  headerHeight: 48,
  headerHidden: false,
  headerMode: 'fixed',
  headerToggleSidebarButton: true,
  headerVisible: true,
  isMobile: false,
  layout: 'sidebar-nav',
  navStyle: 'floating',
  sidebarCollapseShowTitle: false,
  sidebarExtraCollapsedWidth: 60,
  sidebarHidden: false,
  sidebarMixedWidth: 80,
  sidebarTheme: 'light',
  sidebarThemeSub: 'light',
  sidebarWidth: 272,
  sideCollapseWidth: 60,
  tabbarEnable: true,
  tabbarStyleType: 'segment',
  tabbarHeight: 40,
  zIndex: 200,
});

const emit = defineEmits<{
  sideMouseLeave: [];
  toggleSidebar: [];
  'update:sidebarWidth': [value: number];
}>();

const sidebarCollapse = defineModel<boolean>('sidebarCollapse', {
  default: false,
});
const sidebarExpandOnHover = defineModel<boolean>('sidebarExpandOnHover', {
  default: false,
});
const sidebarEnable = defineModel<boolean>('sidebarEnable', { default: true });
const sidebarDraggable = defineModel<boolean>('sidebarDraggable', {
  default: true,
});

const HEADER_TRIGGER_DISTANCE = 12;

const headerIsHidden = ref(false);
const contentRef = ref<HTMLElement | null>(null);
const mainRef = ref<HTMLElement | null>(null);
let lastMouseY: null | number = null;

const { arrivedState, directions, y: scrollY } = useScroll(contentRef, {
  onScroll: handleLayoutScroll,
});

useLayoutViewportHeight();
const { setLayoutHeaderHeight } = useLayoutHeaderStyle();
const { setLayoutFooterHeight } = useLayoutFooterStyle();

const {
  currentLayout,
  isFullContent,
  isHeaderMixedNav,
  isHeaderNav,
  isSidebarMixedNav,
} = useLayout(props);

/** 侧栏是否出现（顶部导航 / 全屏内容时不出现） */
const showSidebar = computed(
  () =>
    !isHeaderNav.value &&
    !isFullContent.value &&
    sidebarEnable.value &&
    !props.sidebarHidden,
);

/** 顶栏是否横跨整页（在侧栏之上） */
const isHeaderFullWidth = computed(
  () =>
    props.headerFullWidth &&
    currentLayout.value === 'sidebar-nav' &&
    !props.isMobile,
);

const sidebarVariant = computed<'floating' | 'inset' | 'sidebar'>(() => {
  if (props.navStyle === 'floating') {
    return 'floating';
  }
  if (props.navStyle === 'embedded') {
    return 'inset';
  }
  return 'sidebar';
});

/** 双列菜单（侧栏混合 / 顶栏混合）时卡片内并排两列 */
const isDoubleColumn = computed(
  () => isSidebarMixedNav.value || isHeaderMixedNav.value,
);

const collapseWidth = computed(() =>
  props.sidebarCollapseShowTitle || isDoubleColumn.value
    ? props.sidebarExtraCollapsedWidth
    : props.sideCollapseWidth,
);

/**
 * 「鼠标悬停展开」：折叠态下鼠标进入侧栏临时展开，离开后恢复折叠，
 * 不写回偏好（区别于手动折叠）。
 */
const hoveringSidebar = ref(false);
const isCollapsed = computed(
  () =>
    sidebarCollapse.value &&
    !(sidebarExpandOnHover.value && hoveringSidebar.value),
);

/** 侧栏卡片总宽：展开时单列 = sidebarWidth，双列 = 混合列 + 内容列 */
const sidebarCardWidth = computed(() => {
  if (isCollapsed.value) {
    return collapseWidth.value;
  }
  return isDoubleColumn.value
    ? props.sidebarMixedWidth + props.sidebarWidth
    : props.sidebarWidth;
});

/** 浮动 / 嵌入卡片四周各留 8px，外壳总宽 = 卡片宽 + 两侧留白 */
const sidebarGutter = computed(() =>
  sidebarVariant.value === 'sidebar' ? 0 : 8,
);

const providerStyle = computed(
  () =>
    ({
      '--panda-header-height': `${props.headerVisible ? props.headerHeight : 0}px`,
      '--sidebar-width': `${sidebarCardWidth.value + sidebarGutter.value * 2}px`,
      '--panda-sidebar-card-width': `${sidebarCardWidth.value}px`,
      '--sidebar-width-icon': `${collapseWidth.value + sidebarGutter.value * 2}px`,
    }) as CSSProperties,
);

const headerWrapperHeight = computed(() => {
  let height = 0;
  if (props.headerVisible && !props.headerHidden) {
    height += props.headerHeight;
  }
  if (props.tabbarEnable) {
    height += props.tabbarHeight;
  }
  return height;
});

const isHeaderAutoActive = computed(
  () => props.headerMode === 'auto' && !isFullContent.value,
);

const isHeaderOverlayModeActive = computed(
  () =>
    (props.headerMode === 'auto' || props.headerMode === 'auto-scroll') &&
    !isFullContent.value,
);

const headerHasShadow = computed(() => scrollY.value > 20);

const contentStyle = computed((): CSSProperties => {
  const { footerEnable, footerFixed, footerHeight } = props;
  return {
    minHeight: footerEnable && !footerFixed ? undefined : 0,
    paddingBottom: `${footerEnable && footerFixed ? footerHeight : 0}px`,
  };
});

const showHeaderToggleButton = computed(
  () => props.headerToggleSidebarButton && showSidebar.value,
);

/** shadcn Sidebar 用 open 表示展开，偏好里是 collapsed */
const sidebarOpen = computed({
  get: () => !isCollapsed.value,
  set: (value: boolean) => {
    if (!value && sidebarExpandOnHover.value && hoveringSidebar.value) {
      // 悬停展开态下被要求折叠：忽略，避免 hover 期间写回偏好
      return;
    }
    sidebarCollapse.value = !value;
  },
});

watch(
  [() => headerWrapperHeight.value, () => isFullContent.value],
  ([height]) => {
    setLayoutHeaderHeight(isFullContent.value ? 0 : height);
  },
  { immediate: true },
);

watch(
  () => props.footerHeight,
  (height: number) => setLayoutFooterHeight(height),
  { immediate: true },
);

watch(
  [() => props.headerMode, () => isFullContent.value],
  () => {
    headerIsHidden.value = false;
  },
);

useEventListener(mainRef, 'mousemove', handleHeaderMouseMove, { passive: true });
useEventListener(mainRef, 'wheel', handleLayoutWheel, { passive: true });

function handleLayoutWheel(event: WheelEvent) {
  lastMouseY = event.clientY;
}

function handleHeaderMouseMove(event: MouseEvent) {
  lastMouseY = event.clientY;
  if (!isHeaderAutoActive.value) {
    return;
  }
  updateHeaderVisibilityFromMouse(lastMouseY);
}

function updateHeaderVisibilityFromMouse(mouseY: null | number) {
  if (arrivedState.top || scrollY.value < headerWrapperHeight.value) {
    headerIsHidden.value = false;
    return;
  }
  if (mouseY === null) {
    return;
  }
  const isInTriggerZone = mouseY <= HEADER_TRIGGER_DISTANCE;
  const isInHeaderZone =
    !headerIsHidden.value && mouseY <= headerWrapperHeight.value;
  headerIsHidden.value = !(isInTriggerZone || isInHeaderZone);
}

function handleLayoutScroll() {
  if (isHeaderAutoActive.value) {
    updateHeaderVisibilityFromMouse(lastMouseY);
    return;
  }
  if (props.headerMode !== 'auto-scroll' || isFullContent.value) {
    return;
  }
  headerIsHidden.value = resolveHeaderHiddenOnScroll({
    arrivedTop: arrivedState.top,
    currentHidden: headerIsHidden.value,
    directionDown: directions.bottom,
    directionUp: directions.top,
    headerHeight: headerWrapperHeight.value,
    scrollTop: scrollY.value,
  });
}

const idMainContent = ELEMENT_ID_MAIN_CONTENT;
const idLayoutScroll = ELEMENT_ID_LAYOUT_SCROLL;

function handleSidebarLeave() {
  hoveringSidebar.value = false;
  emit('sideMouseLeave');
}
</script>

<template>
  <div
    data-layout-region="layout"
    :data-layout="currentLayout"
    :data-header-full-width="isHeaderFullWidth"
    :data-mobile="isMobile"
    :data-nav-style="navStyle"
    class="flex h-full min-h-0 w-full flex-col overflow-hidden"
  >
    <!-- 顶栏占满宽度：放在 SidebarProvider 之外，横跨整页 -->
    <div
      v-if="isHeaderFullWidth"
      :style="{ '--sidebar-width': `${sidebarCardWidth}px` }"
      class="shrink-0"
    >
      <LayoutHeaderBlock
        :header-enable="headerVisible"
        :header-height="headerHeight"
        :header-hidden="headerHidden"
        :header-shadow="headerHasShadow"
        :header-theme="headerTheme"
        :is-header-hidden="headerIsHidden || isFullContent"
        :is-mobile="isMobile"
        :show-toggle-button="showHeaderToggleButton"
        :tabbar-enable="tabbarEnable"
        :tabbar-height="tabbarHeight"
        :tabbar-style-type="tabbarStyleType"
        toggle-mode="emit"
        :wrapper-height="headerWrapperHeight"
        :z-index="zIndex"
        @toggle-sidebar="emit('toggleSidebar')"
      >
        <template v-if="$slots.header" #header>
          <slot name="header" />
        </template>
        <template v-if="$slots.tabbar" #tabbar>
          <slot name="tabbar" />
        </template>
      </LayoutHeaderBlock>
    </div>

    <SidebarProvider
      v-model:open="sidebarOpen"
      :style="providerStyle"
      class="panda-shell h-full min-h-0 w-full flex-1"
    >
      <Sidebar
        v-if="showSidebar"
        :collapsible="isMobile ? 'offcanvas' : 'icon'"
        data-layout-region="sidebar"
        :data-sidebar-theme="sidebarTheme"
        :variant="sidebarVariant"
        class="panda-shell__sidebar"
        @mouseenter="hoveringSidebar = true"
        @mouseleave="handleSidebarLeave"
      >
        <SidebarHeader
          v-if="$slots.logo"
          class="panda-shell__sidebar-header shrink-0 justify-center px-2"
          :style="{ height: `${headerHeight}px` }"
        >
          <slot name="logo" />
        </SidebarHeader>

        <SidebarContent class="panda-shell__sidebar-content gap-0">
          <div v-if="isDoubleColumn" class="flex min-h-0 flex-1 overflow-hidden">
            <div
              class="shrink-0 overflow-x-hidden overflow-y-auto transition-[width] duration-200"
              :style="{
                width: `${isCollapsed ? collapseWidth : sidebarMixedWidth}px`,
              }"
            >
              <slot name="mixed-menu" />
            </div>
            <div
              v-if="!isCollapsed"
              class="min-w-0 flex-1 overflow-x-hidden overflow-y-auto"
              :style="{ width: `${sidebarWidth}px` }"
            >
              <slot name="side-extra" />
            </div>
          </div>

          <slot v-else name="menu" />
        </SidebarContent>


        <SidebarRail
          v-if="!isMobile"
          :collapse-width="collapseWidth"
          :draggable="sidebarDraggable"
          :max="360"
          :min="160"
          :width="sidebarWidth"
          @update:width="(value: number) => emit('update:sidebarWidth', value)"
        />
      </Sidebar>

      <SidebarInset
        ref="mainRef"
        class="panda-shell__main min-w-0 overflow-hidden bg-background"
      >
        <!-- 顶栏在侧栏右侧（默认） -->
        <LayoutHeaderBlock
          v-if="!isHeaderFullWidth"
          :header-enable="headerVisible"
          :header-height="headerHeight"
          :header-hidden="headerHidden"
          :header-shadow="headerHasShadow"
          :header-theme="headerTheme"
          :is-header-hidden="headerIsHidden || isFullContent"
          :is-mobile="isMobile"
          :show-toggle-button="showHeaderToggleButton"
          :tabbar-enable="tabbarEnable"
          :tabbar-height="tabbarHeight"
          :tabbar-style-type="tabbarStyleType"
          :wrapper-height="headerWrapperHeight"
          :z-index="zIndex"
        >
          <template v-if="$slots.header" #header>
            <slot name="header" />
          </template>
          <template v-if="$slots.tabbar" #tabbar>
            <slot name="tabbar" />
          </template>
        </LayoutHeaderBlock>

        <div
          :id="idLayoutScroll"
          ref="contentRef"
          data-layout-region="scroll"
          :style="{
            ...contentStyle,
            paddingTop: isHeaderOverlayModeActive
              ? `${headerWrapperHeight}px`
              : undefined,
          }"
          class="relative flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto bg-background"
        >
          <div v-if="$slots['content-banner']" class="shrink-0">
            <slot name="content-banner" />
          </div>

          <LayoutContent
            :id="idMainContent"
            :content-compact="contentCompact"
            :content-compact-width="contentCompactWidth"
            :padding="contentPadding"
            :padding-bottom="contentPaddingBottom"
            :padding-left="contentPaddingLeft"
            :padding-right="contentPaddingRight"
            :padding-top="contentPaddingTop"
          >
            <slot name="content" />

            <template #overlay>
              <slot name="content-overlay" />
            </template>
          </LayoutContent>

          <LayoutFooter
            v-if="footerEnable"
            :fixed="footerFixed"
            :height="footerHeight"
            :show="!isFullContent"
            width="100%"
            :z-index="zIndex"
          >
            <slot name="footer" />
          </LayoutFooter>
        </div>
      </SidebarInset>

      <slot name="extra" />
    </SidebarProvider>
  </div>
</template>

<style>
/*
 * shadcn Sidebar 外壳对齐参考站（Panis）。
 * 结构说明：Sidebar 根节点带 data-variant，传入的 class / $attrs 落在
 * 内层的固定定位容器上，卡片本身是 [data-sidebar='sidebar']。
 */

/* 卡片底色跟随主题侧栏色 */
.panda-shell__sidebar [data-sidebar='sidebar'] {
  background-color: hsl(var(--sidebar));
}

/* 浮动卡片：圆角 + 描边 + 轻阴影（参考站 272px 卡片 / 四周 8px 留白） */
[data-variant='floating'] .panda-shell__sidebar > [data-sidebar='sidebar'] {
  border: 1px solid hsl(var(--border));
  border-radius: calc(var(--radius, 0.5rem) + 4px);
  box-shadow: 0 12px 32px -20px hsl(220deg 30% 12% / 22%);
}

/* 卡片宽度固定为内容宽度，留白由固定容器的 padding 提供 */
[data-variant='floating'] .panda-shell__sidebar > [data-sidebar='sidebar'],
[data-variant='inset'] .panda-shell__sidebar > [data-sidebar='sidebar'] {
  width: var(--panda-sidebar-card-width);
}

/* 菜单行圆角随主题圆角收敛 */
.panda-shell__sidebar [data-sidebar='menu-button'] {
  border-radius: max(calc(var(--radius, 0.5rem) - 4px), 4px);
}

/* 浮动 / 嵌入变体下不再重复描边（由卡片承担） */
[data-variant='floating'] .panda-shell__sidebar,
[data-variant='inset'] .panda-shell__sidebar {
  border-inline: 0;
}

/* 内容区与页签、顶栏同为白底，页面独立卡片自带内边距，这里不再外扩留白 */
.panda-shell__main {
  background-color: hsl(var(--background));
}

/*
 * 固定定位容器贴视口顶端（inset-y-0），
 * 顶栏占满宽度时它会被顶栏压住，需要整体下移一个顶栏高度。
 */
[data-header-full-width='true'] .panda-shell__sidebar {
  top: var(--panda-header-height, 0);
  height: calc(100svh - var(--panda-header-height, 0px));
}
</style>
