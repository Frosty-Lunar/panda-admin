<script setup lang="ts">
import type { TabsEmits, TabsProps } from './types';

import { useForwardPropsEmits } from '@panda-core/composables';
import { ChevronsLeft, ChevronsRight } from '@panda-core/icons';
import { PandaScrollbar } from '@panda-core/shadcn-ui';

import { Tabs, TabsChrome, TabsSegment } from './components';
import { useTabsDrag } from './use-tabs-drag';
import { useTabsViewScroll } from './use-tabs-view-scroll';

interface Props extends TabsProps {}

defineOptions({
  name: 'TabsView',
});

const props = withDefaults(defineProps<Props>(), {
  contentClass: 'panda-tabs-content',
  draggable: true,
  styleType: 'chrome',
  wheelable: true,
});

const emit = defineEmits<TabsEmits>();

const forward = useForwardPropsEmits(props, emit);

const {
  handleScrollAt,
  handleWheel,
  // @ts-expect-error unused
  scrollbarRef,
  scrollDirection,
  scrollIsAtLeft,
  scrollIsAtRight,
  showScrollButton,
} = useTabsViewScroll(props);

function onWheel(e: WheelEvent) {
  if (props.wheelable) {
    handleWheel(e);
    e.stopPropagation();
    e.preventDefault();
  }
}

useTabsDrag(props, emit);
</script>

<template>
  <div class="flex h-full flex-1 overflow-hidden">
    <!-- 左侧滚动按钮 -->
    <span
      v-show="showScrollButton"
      :class="{
        'cursor-pointer text-muted-foreground hover:bg-muted': !scrollIsAtLeft,
        'pointer-events-none opacity-30': scrollIsAtLeft,
      }"
      class="border-r px-2"
      @click="scrollDirection('left')"
    >
      <ChevronsLeft class="size-4 h-full" />
    </span>

    <div
      :class="{
        'pt-0.75': styleType === 'chrome',
      }"
      class="size-full flex-1 overflow-hidden"
    >
      <PandaScrollbar
        ref="scrollbarRef"
        :shadow-bottom="false"
        :shadow-top="false"
        class="tabs-view-scrollbar h-full"
        scroll-bar-class="!hidden"
        shadow
        shadow-left
        shadow-right
        @scroll-at="handleScrollAt"
        @wheel="onWheel"
      >
        <TabsChrome
          v-if="styleType === 'chrome'"
          v-bind="{ ...forward, ...$attrs, ...$props }"
        />

        <TabsSegment
          v-else-if="styleType === 'segment'"
          v-bind="{ ...forward, ...$attrs, ...$props }"
        />

        <Tabs v-else v-bind="{ ...forward, ...$attrs, ...$props }" />
      </PandaScrollbar>
    </div>

    <!-- 右侧滚动按钮 -->
    <span
      v-show="showScrollButton"
      :class="{
        'cursor-pointer text-muted-foreground hover:bg-muted': !scrollIsAtRight,
        'pointer-events-none opacity-30': scrollIsAtRight,
      }"
      class="cursor-pointer border-l px-2 text-muted-foreground hover:bg-muted"
      @click="scrollDirection('right')"
    >
      <ChevronsRight class="size-4 h-full" />
    </span>
  </div>
</template>

<style>
/*
 * 标签条横向滚动（多标签溢出时）：
 * 1. 不渲染 / 隐藏 reka 横向滚动条（左右 « » 负责滚动）
 * 2. 禁止 viewport 的 overflow:scroll 预留滚动条槽
 * 3. 只把 .panda-tabs-content / .tabs-chrome 拉满高度
 *    —— 绝不能 viewport > *，否则滚动条轨道也会 height:100% 变成整条青绿胶囊
 */
.tabs-view-scrollbar [data-reka-scroll-area-viewport],
.tabs-view-scrollbar [data-slot='scroll-area-viewport'] {
  overflow: auto hidden !important;
  scrollbar-width: none !important;
  -ms-overflow-style: none !important;
}

.tabs-view-scrollbar [data-reka-scroll-area-viewport]::-webkit-scrollbar,
.tabs-view-scrollbar [data-slot='scroll-area-viewport']::-webkit-scrollbar {
  display: none !important;
  width: 0 !important;
  height: 0 !important;
  background: transparent !important;
}

/* 隐藏 reka 自定义滚动条（含纵向默认条 + 横向条） */
.tabs-view-scrollbar [data-slot='scroll-area-scrollbar'],
.tabs-view-scrollbar [data-slot='scroll-area-thumb'],
.tabs-view-scrollbar [data-slot='scroll-area-corner'] {
  display: none !important;
  visibility: hidden !important;
  width: 0 !important;
  min-width: 0 !important;
  height: 0 !important;
  min-height: 0 !important;
  pointer-events: none !important;
  opacity: 0 !important;
}

/*
 * reka 的 ScrollAreaViewport 内部还有一层无 class 的 content wrapper，
 * 因此标签列表不是 viewport 的直接子元素，必须先把 wrapper 撑满，
 * 否则 height:100% 解析不到确定高度，标签会被压成文字行高（约 18px）。
 */
.tabs-view-scrollbar [data-reka-scroll-area-viewport] > div,
.tabs-view-scrollbar [data-slot='scroll-area-viewport'] > div {
  box-sizing: border-box !important;
  height: 100% !important;
  min-height: 100% !important;
}

/* 标签列表拉满视口高度（descendant，跳过 reka 的 wrapper） */
.tabs-view-scrollbar [data-reka-scroll-area-viewport] .panda-tabs-content,
.tabs-view-scrollbar [data-reka-scroll-area-viewport] .tabs-chrome,
.tabs-view-scrollbar [data-slot='scroll-area-viewport'] .panda-tabs-content,
.tabs-view-scrollbar [data-slot='scroll-area-viewport'] .tabs-chrome {
  box-sizing: border-box !important;
  display: flex !important;
  align-items: stretch !important;
  height: 100% !important;
  min-height: 100% !important;
}
</style>
