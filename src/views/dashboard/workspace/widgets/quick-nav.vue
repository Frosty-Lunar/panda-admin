<script lang="ts" setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { PandaIcon } from '@panda/common-ui';
import { useAccessStore } from '@panda/stores';

import { $t } from '#/locales';

const router = useRouter();
const accessStore = useAccessStore();

interface AccessMenu {
  children?: AccessMenu[];
  icon?: unknown;
  name?: string;
  path?: string;
}

interface NavItem {
  icon: string;
  title: string;
  path: string;
}

const VISIBLE_COUNT = 9;

function flattenLeafMenus(menus: AccessMenu[]): NavItem[] {
  const result: NavItem[] = [];
  for (const menu of menus) {
    if (menu.children?.length) {
      result.push(...flattenLeafMenus(menu.children));
    } else if (menu.path) {
      result.push({
        icon: typeof menu.icon === 'string' ? menu.icon : 'lucide:file',
        path: menu.path,
        title: menu.name ?? menu.path,
      });
    }
  }
  return result;
}

const navItems = computed(() => flattenLeafMenus(accessStore.accessMenus));

const expanded = ref(false);

/** 常用入口优先：默认只露出前九个，其余折叠为「更多功能」，避免整堵菜单墙。 */
const visibleItems = computed(() =>
  expanded.value ? navItems.value : navItems.value.slice(0, VISIBLE_COUNT),
);
const hasMore = computed(() => navItems.value.length > VISIBLE_COUNT);

function navTo(item: NavItem) {
  router.push(item.path).catch(() => {});
}
</script>

<template>
  <div
    v-if="navItems.length === 0"
    class="rounded-md border border-dashed border-border/70 bg-muted/30 py-5 text-center text-xs text-muted-foreground"
  >
    {{ $t('page.dashboard.workspace.noAvailableMenus') }}
  </div>
  <div v-else>
    <div class="grid grid-cols-3 gap-2">
      <button
        v-for="item in visibleItems"
        :key="item.path"
        class="group flex h-16 cursor-pointer flex-col items-center justify-center gap-1.5 overflow-hidden rounded-lg border border-border/60 bg-background/75 px-1.5 text-center shadow-sm outline-none transition-colors duration-200 hover:border-primary/30 hover:bg-primary/[0.04] focus-visible:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary/30"
        type="button"
        @click="navTo(item)"
      >
        <span
          class="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105"
        >
          <PandaIcon :icon="item.icon" class="size-4" />
        </span>
        <span
          class="w-full truncate text-[11px] font-medium leading-tight text-foreground/80"
        >
          {{ item.title }}
        </span>
      </button>
    </div>

    <button
      v-if="hasMore"
      class="mt-2 flex w-full cursor-pointer items-center justify-center gap-1 rounded-md py-1 text-[11px] text-muted-foreground transition-colors hover:bg-primary/[0.04] hover:text-primary"
      type="button"
      @click="expanded = !expanded"
    >
      {{
        expanded
          ? $t('page.dashboard.workspace.collapse')
          : $t('page.dashboard.workspace.moreFunctions')
      }}
      <PandaIcon
        :icon="expanded ? 'lucide:chevron-up' : 'lucide:chevron-down'"
        class="size-3"
      />
    </button>
  </div>
</template>
