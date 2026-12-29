<script lang="ts" setup>
import { computed } from 'vue';
import { useRoute } from 'vue-router';

import { useContentMaximize, useTabs } from '@panda/hooks';
import { preferences } from '@panda/preferences';
import { useTabbarStore } from '@panda/stores';

import {
  TabsToolMore,
  TabsToolRefresh,
  TabsToolScreen,
  TabsView,
} from '@panda-core/tabs-ui';

import { useMagicKeys, whenever } from '@vueuse/core';

import { useTabbar } from './use-tabbar';

defineOptions({
  name: 'LayoutTabbar',
});

defineProps<{ showIcon?: boolean; theme?: string }>();

const route = useRoute();
const tabbarStore = useTabbarStore();
const { contentIsMaximize, toggleMaximize } = useContentMaximize();
const { refreshTab, unpinTab } = useTabs();

const {
  createContextMenus,
  currentActive,
  currentTabs,
  handleClick,
  handleClose,
} = useTabbar();

const menus = computed(() => {
  const tab = tabbarStore.getTabByKey(currentActive.value);
  const menus = createContextMenus(tab);
  return menus.map((item) => {
    return {
      ...item,
      label: item.text,
      value: item.key,
    };
  });
});

// 刷新后如果不保持tab状态，关闭其他tab
if (!preferences.tabbar.persist) {
  tabbarStore.closeOtherTabs(route);
}

/**
 * 快捷序号切换（偏好设置 → 标签栏 → 快捷序号）：
 * Alt + 1 至 Alt + 9 切换到对应序号的页签。
 * 光标位于输入框或弹窗中时不响应，以免影响输入。
 */
function switchTabByIndex(index: number) {
  if (!preferences.tabbar.quickSwitch) return;
  const el = document.activeElement as HTMLElement | null;
  if (
    el &&
    (el.tagName === 'INPUT' ||
      el.tagName === 'TEXTAREA' ||
      el.isContentEditable ||
      el.closest('[role="dialog"], [role="alertdialog"]'))
  ) {
    return;
  }
  const tab = (currentTabs.value ?? [])[index] as undefined | { key?: string };
  if (tab?.key) {
    handleClick(tab.key);
  }
}

const keys = useMagicKeys({ passive: false });
for (let index = 1; index <= 9; index++) {
  const combo = keys[`Alt+${index}`];
  if (combo) {
    whenever(combo, () => switchTabByIndex(index - 1));
  }
}
</script>

<template>
  <TabsView
    :active="currentActive"
    :class="theme"
    :context-menus="createContextMenus"
    :draggable="
      preferences.tabbar.draggable && !preferences.tabbar.groupByModule
    "
    :group-by-module="preferences.tabbar.groupByModule"
    :quick-switch="preferences.tabbar.quickSwitch"
    :show-icon="showIcon"
    :style-type="preferences.tabbar.styleType"
    :tabs="currentTabs"
    :wheelable="preferences.tabbar.wheelable"
    :middle-click-to-close="preferences.tabbar.middleClickToClose"
    @close="handleClose"
    @sort-tabs="tabbarStore.sortTabs"
    @unpin="unpinTab"
    @update:active="handleClick"
  />
  <div class="flex-center h-full">
    <TabsToolMore v-if="preferences.tabbar.showMore" :menus="menus" />
    <TabsToolRefresh
      v-if="preferences.tabbar.showRefresh"
      @refresh="refreshTab"
    />
    <TabsToolScreen
      v-if="preferences.tabbar.showMaximize"
      :screen="contentIsMaximize"
      @change="toggleMaximize"
      @update:screen="toggleMaximize"
    />
  </div>
</template>
