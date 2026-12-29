<script lang="ts" setup>
import type { TabDefinition } from '@panda-core/typings';

import type { TabConfig, TabsProps } from '../../types';

import { computed, ref } from 'vue';

import { Pin, X } from '@panda-core/icons';
import { PandaContextMenu, PandaIcon } from '@panda-core/shadcn-ui';

interface Props extends TabsProps {}

defineOptions({
  name: 'PandaTabs',

  inheritAttrs: false,
});
const props = withDefaults(defineProps<Props>(), {
  contentClass: 'panda-tabs-content',
  contextMenus: () => [],
  groupByModule: false,
  quickSwitch: false,
  tabs: () => [],
});

const emit = defineEmits<{
  close: [string];
  unpin: [TabDefinition];
}>();
const active = defineModel<string | undefined>('active', {
  default: undefined,
});

const typeWithClass = computed(() => {
  const typeClasses: Record<string, { active: string; content: string }> = {
    brisk: {
      active: 'bg-primary/15 dark:bg-accent',
      content: `h-full after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-full after:h-[1.5px] after:bg-primary after:scale-x-0 after:transition-[transform] after:ease-out after:duration-300 hover:after:scale-x-100 after:origin-left [&.is-active]:after:scale-x-100 [&:not(:first-child)]:border-l last:border-r last:border-r border-border`,
    },
    button: {
      active: 'border-primary bg-primary text-primary-foreground',
      content:
        'my-1 mr-1 h-auto rounded-md border border-border bg-card px-1 opacity-85 hover:opacity-100',
    },
    capsule: {
      active: 'bg-primary/12 text-primary dark:bg-primary/20',
      content:
        'my-1 mr-1 h-auto rounded-full border border-transparent bg-muted/50 px-1',
    },
    card: {
      active: 'bg-primary/15 dark:bg-accent',
      content:
        'h-[calc(100%-6px)] rounded-md ml-2 border border-border  transition-all',
    },
    indicator: {
      active: 'bg-transparent',
      content: `h-full relative after:content-[''] after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2 after:h-[2px] after:w-4/5 after:rounded-full after:bg-primary after:scale-x-0 after:transition-transform after:duration-300 [&.is-active]:after:scale-x-100 [&:not(:first-child)]:border-l last:border-r border-border`,
    },
    plain: {
      active: 'bg-primary/15 dark:bg-accent',
      content:
        'h-full [&:not(:first-child)]:border-l last:border-r border-border',
    },
  };

  return typeClasses[props.styleType || 'plain'] || { active: '', content: '' };
});

const tabsView = computed(() => {
  return props.tabs.map((tab) => {
    const { fullPath, matched, meta, name, path, key } = tab || {};
    const { affixTab, icon, newTabTitle, tabClosable, title } = meta || {};
    return {
      affixTab: !!affixTab,
      closable: Reflect.has(meta, 'tabClosable') ? !!tabClosable : true,
      fullPath,
      icon: icon as string,
      key,
      matched,
      meta,
      name,
      path,
      title: (newTabTitle || title || name) as string,
    } as TabConfig;
  });
});

type RenderRow =
  | {
      collapsed: boolean;
      count: number;
      key: string;
      remainsActive: boolean;
      title: string;
      type: 'group';
    }
  | {
      index: number;
      key: string;
      tab: TabConfig;
      type: 'tab';
    };

/** 分组展开状态（按组标题记录） */
const collapsedGroups = ref<Record<string, boolean>>({});

function toggleGroup(key: string) {
  collapsedGroups.value[key] = !collapsedGroups.value[key];
}

/**
 * 标签所属一级菜单的名称（按模块分组用）：
 * 取匹配链中叶子路由的上一级；一级页面自身即为分组。
 */
function groupTitleOf(tab: TabConfig): string {
  const matched = ((tab as unknown as { matched?: unknown[] }).matched ??
    []) as {
    meta?: { title?: string };
  }[];
  if (matched.length >= 2) {
    const parent = matched[matched.length - 2];
    if (parent?.meta?.title) {
      return parent.meta.title;
    }
  }
  return tab.title;
}

/** 渲染列表：固定标签在最前；分组模式插入组头，收起时只保留当前页 */
const renderRows = computed((): RenderRow[] => {
  const tabs = tabsView.value;
  const rows: RenderRow[] = [];
  const affixTabs = tabs.filter((tab) => tab.affixTab);
  const normalTabs = tabs.filter((tab) => !tab.affixTab);

  for (const tab of affixTabs) {
    rows.push({
      index: tabs.indexOf(tab),
      key: tab.key,
      tab,
      type: 'tab',
    });
  }

  if (!props.groupByModule) {
    for (const tab of normalTabs) {
      rows.push({
        index: tabs.indexOf(tab),
        key: tab.key,
        tab,
        type: 'tab',
      });
    }
    return rows;
  }

  const groups = new Map<string, TabConfig[]>();
  for (const tab of normalTabs) {
    const title = groupTitleOf(tab);
    const group = groups.get(title);
    if (group) {
      group.push(tab);
    } else {
      groups.set(title, [tab]);
    }
  }

  for (const [title, groupTabs] of groups) {
    const collapsed = !!collapsedGroups.value[title];
    const activeTab = groupTabs.find((tab) => tab.key === active.value);
    rows.push({
      collapsed,
      count: groupTabs.length,
      key: `group:${title}`,
      remainsActive: !!activeTab,
      title,
      type: 'group',
    });
    if (collapsed) {
      if (activeTab) {
        rows.push({
          index: tabs.indexOf(activeTab),
          key: activeTab.key,
          tab: activeTab,
          type: 'tab',
        });
      }
    } else {
      for (const tab of groupTabs) {
        rows.push({
          index: tabs.indexOf(tab),
          key: tab.key,
          tab,
          type: 'tab',
        });
      }
    }
  }
  return rows;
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
    class="relative flex! h-full w-max items-stretch overflow-hidden pr-6"
  >
    <TransitionGroup class="flex h-full" name="slide-left" tag="div">
      <template v-for="row in renderRows" :key="row.key">
        <div
          v-if="row.type === 'group'"
          class="mx-1 my-auto flex h-[calc(100%-12px)] cursor-pointer items-center gap-1 rounded-full bg-muted/70 px-2 text-xs whitespace-nowrap text-muted-foreground transition-colors first:ml-2 select-none hover:bg-muted"
          @click="toggleGroup(row.key)"
        >
          <span class="max-w-24 truncate">{{ row.title }}</span>
          <span
            v-if="row.collapsed"
            class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/15 px-1 text-[10px] text-primary"
          >
            {{ row.count }}
          </span>
          <svg
            :class="{ 'rotate-180': row.collapsed }"
            class="size-3 transition-transform"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>
        <div
          v-else
          :class="[
            {
              draggable: !row.tab.affixTab,
              'affix-tab': row.tab.affixTab,
            },
            typeWithClass.content,
            row.tab.key === active ? ['is-active', typeWithClass.active] : '',
          ]"
          :data-index="row.index"
          :data-tabs-style="styleType"
          class="group tab-item translate-all relative flex cursor-pointer select-none [&:not(.is-active)]:hover:bg-accent"
          data-tab-item="true"
          @click="active = row.tab.key"
          @mousedown="onMouseDown($event, row.tab)"
        >
          <PandaContextMenu
            :handler-data="row.tab"
            :menus="contextMenus"
            :modal="false"
            item-class="pr-6"
          >
            <div class="relative flex size-full items-center">
              <!-- extra -->
              <div
                class="absolute top-1/2 right-1.5 z-3 translate-y-[-50%] overflow-hidden"
              >
                <!-- close-icon -->
                <X
                  v-show="
                    !row.tab.affixTab && tabsView.length > 1 && row.tab.closable
                  "
                  class="size-3 cursor-pointer rounded-full stroke-accent-foreground/80 transition-all group-[.is-active]:text-primary hover:bg-accent hover:stroke-accent-foreground group-[.is-active]:dark:text-accent-foreground"
                  @click.stop="() => emit('close', row.tab.key)"
                />
                <Pin
                  v-show="
                    row.tab.affixTab && tabsView.length > 1 && row.tab.closable
                  "
                  class="mt-px size-3.5 cursor-pointer rounded-full transition-all group-[.is-active]:text-primary hover:bg-accent hover:stroke-accent-foreground group-[.is-active]:dark:text-accent-foreground"
                  @click.stop="() => emit('unpin', row.tab)"
                />
              </div>

              <!-- tab-item-main -->
              <div
                class="tab-main mx-3 mr-4 flex h-full items-center overflow-hidden rounded-tl-[5px] rounded-tr-[5px] pr-3 text-accent-foreground transition-all duration-300 group-[.is-active]:text-primary group-[.is-active]:dark:text-accent-foreground"
              >
                <span
                  v-if="quickSwitch && row.index < 9 && !row.tab.affixTab"
                  class="mr-1.5 text-[10px] tabular-nums opacity-60"
                >
                  {{ row.index + 1 }}
                </span>
                <PandaIcon
                  v-if="showIcon"
                  :icon="row.tab.icon"
                  class="mr-2 flex size-4 items-center overflow-hidden group-hover:animate-[shrink_0.3s_ease-in-out]"
                  fallback
                />

                <span class="flex-1 overflow-hidden text-sm whitespace-nowrap">
                  {{ row.tab.title }}
                </span>
              </div>
            </div>
          </PandaContextMenu>
        </div>
      </template>
    </TransitionGroup>
  </div>
</template>

<style scoped>
/* 按钮风格激活态：标题反白 */
.tab-item[data-tabs-style='button'].is-active .tab-main {
  color: hsl(var(--primary-foreground)) !important;
}

/* 胶囊风格激活态 */
.tab-item[data-tabs-style='capsule'].is-active .tab-main {
  color: hsl(var(--primary)) !important;
}
</style>
