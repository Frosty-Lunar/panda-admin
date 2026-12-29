<script setup lang="ts">
import type { TabDefinition } from '@panda-core/typings';

import type { TabConfig, TabsProps } from '../../types';

import { computed } from 'vue';

import { Pin, X } from '@panda-core/icons';
import { PandaContextMenu, PandaIcon } from '@panda-core/shadcn-ui';

/**
 * 分段式标签条（参考站风格）：
 * 整条是浅灰凹槽（bg-muted + 4px 内边距 + 圆角），
 * 每个页签是 28px 高的圆角小块，激活时白底、深色字、轻微阴影。
 */
interface Props extends TabsProps {}

defineOptions({
  name: 'PandaTabsSegment',
  inheritAttrs: false,
});

const props = withDefaults(defineProps<Props>(), {
  contentClass: 'panda-tabs-content',
  contextMenus: () => [],
  tabs: () => [],
});

const emit = defineEmits<{
  close: [string];
  unpin: [TabDefinition];
}>();

const active = defineModel<string | undefined>('active', {
  default: undefined,
});

const tabsView = computed(() => {
  return props.tabs.map((tab) => {
    const { fullPath, meta, name, path, key } = tab || {};
    const { affixTab, icon, newTabTitle, tabClosable, title } = meta || {};
    return {
      affixTab: !!affixTab,
      closable: Reflect.has(meta, 'tabClosable') ? !!tabClosable : true,
      fullPath,
      icon: icon as string,
      key,
      meta,
      name,
      path,
      title: (newTabTitle || title || name) as string,
    } as TabConfig;
  });
});

function onMouseDown(e: MouseEvent, tab: TabConfig) {
  if (
    e.button === 1 &&
    tab.closable &&
    !tab.affixTab &&
    tabsView.value.length > 1 &&
    props.middleClickToClose
  ) {
    e.preventDefault();
    e.stopPropagation();
    emit('close', tab.key);
  }
}
</script>

<template>
  <div
    :class="contentClass"
    class="tabs-segment flex! h-full w-max items-center gap-1 pr-2"
  >
    <TransitionGroup class="flex h-full items-center gap-1" name="slide-left" tag="div">
      <div
        v-for="(tab, i) in tabsView"
        :key="tab.key"
        :class="[
          {
            'is-active': tab.key === active,
            draggable: !tab.affixTab,
            'affix-tab': tab.affixTab,
          },
        ]"
        :data-index="i"
        class="tabs-segment__item group relative flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs whitespace-nowrap transition-colors select-none"
        data-tab-item="true"
        @click="active = tab.key"
        @mousedown="onMouseDown($event, tab)"
      >
        <PandaContextMenu
          :handler-data="tab"
          :menus="contextMenus"
          :modal="false"
          item-class="pr-6"
        >
          <span class="flex items-center gap-1.5">
            <PandaIcon
              v-if="showIcon"
              :icon="tab.icon"
              class="size-3.5 shrink-0"
            />
            <span class="max-w-40 truncate">{{ tab.title }}</span>

            <!-- 关闭 / 固定：悬浮或激活时出现 -->
            <X
              v-show="!tab.affixTab && tabsView.length > 1 && tab.closable"
              class="size-3 shrink-0 rounded-full opacity-0 transition-opacity group-hover:opacity-70 hover:bg-accent hover:opacity-100 group-[.is-active]:opacity-50 group-[.is-active]:hover:opacity-100"
              @click.stop="() => emit('close', tab.key)"
            />
            <Pin
              v-show="tab.affixTab && tabsView.length > 1 && tab.closable"
              class="size-3 shrink-0 opacity-50 transition-opacity hover:opacity-100"
              @click.stop="() => emit('unpin', tab)"
            />
          </span>
        </PandaContextMenu>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.tabs-segment__item {
  color: hsl(var(--muted-foreground));
}

.tabs-segment__item:hover:not(.is-active) {
  color: hsl(var(--foreground));
}

.tabs-segment__item.is-active {
  color: hsl(var(--foreground));
  background-color: hsl(var(--background));
  box-shadow: 0 1px 2px hsl(220deg 30% 12% / 8%);
}
</style>
