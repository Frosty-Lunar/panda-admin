<script setup lang="ts">
import type { Component } from 'vue';

import type { MenuRecordRaw } from '@panda/types';

import { computed, onMounted } from 'vue';

import { IconifyIcon } from '@panda-core/icons';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from '@panda-core/shadcn-ui';

import { useDict } from '#/composables/useDict';

/**
 * shadcn 原语实现的侧栏菜单。
 *
 * 分组由菜单表的 group_code 决定，取值来自字典 system_menu_group（常用 / 运维）；
 * 没有 group_code 的菜单归入「其它」，空分组不会渲染。
 */
interface Props {
  /** 折叠为图标栏 */
  collapse?: boolean;
  /** 当前激活路径 */
  defaultActive?: string;
  /** 菜单数据 */
  menus: MenuRecordRaw[];
  /** 圆角风格 */
  rounded?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  collapse: false,
  defaultActive: '',
  menus: () => [],
  rounded: true,
});

const emit = defineEmits<{
  open: [string, string[]];
  /** 第二个参数沿用 menu-ui 的约定：竖排菜单传 'vertical' */
  select: [string, string];
}>();

/** 分组字典：键值 → 分组标题，顺序按字典 sort */
const {
  getLabel,
  load: loadGroupDict,
  options: groupOptions,
} = useDict('system_menu_group');

onMounted(() => {
  void loadGroupDict();
});

const UNGROUPED = '__ungrouped__';

interface MenuGroup {
  code: string;
  label: string;
  menus: MenuRecordRaw[];
  sort: number;
}

const groupSort = computed(() => {
  const map = new Map<string, number>();
  groupOptions.value.forEach((item, index) => {
    map.set(String(item.value), index);
  });
  return map;
});

const groups = computed<MenuGroup[]>(() => {
  const buckets = new Map<string, MenuRecordRaw[]>();
  for (const menu of props.menus) {
    const code = menu.groupCode || UNGROUPED;
    const list = buckets.get(code) ?? [];
    list.push(menu);
    buckets.set(code, list);
  }

  return [...buckets.entries()]
    .map(([code, menus]) => {
      const dictLabel = code === UNGROUPED ? '' : getLabel(code);
      return {
        code,
        label:
          code === UNGROUPED
            ? '其它'
            : dictLabel && dictLabel !== code
              ? dictLabel
              : code,
        menus,
        sort:
          code === UNGROUPED
            ? Number.MAX_SAFE_INTEGER
            : (groupSort.value.get(code) ?? 999),
      };
    })
    .sort((a, b) => a.sort - b.sort);
});

function isActive(path: string) {
  return props.defaultActive === path;
}

/** 一个路径是否在其祖先链上（用于展开父级） */
function isOpen(menu: MenuRecordRaw) {
  if (!props.defaultActive) {
    return false;
  }
  if (menu.path === props.defaultActive) {
    return true;
  }
  return (menu.children ?? []).some(
    (child) =>
      child.path === props.defaultActive ||
      child.children?.some((c) => c.path === props.defaultActive),
  );
}

function handleSelect(menu: MenuRecordRaw) {
  emit('select', menu.path, 'vertical');
}

function resolveIcon(icon?: Component | string) {
  return typeof icon === 'string' ? icon : '';
}

/** 三级菜单里的叶子项 */
function leafChildren(menu: MenuRecordRaw) {
  return (menu.children ?? []).filter(
    (child) => !child.children || child.children.length === 0,
  );
}
</script>

<template>
  <SidebarGroup
    v-for="group in groups"
    :key="group.code"
    class="panda-sidebar-nav px-2 py-2"
  >
    <SidebarGroupLabel
      class="h-8 px-2 text-xs group-data-[collapsible=icon]:hidden"
    >
      {{ group.label }}
    </SidebarGroupLabel>
    <SidebarGroupContent>
      <SidebarMenu>
        <SidebarMenuItem v-for="menu in group.menus" :key="menu.path">
          <!-- 无子菜单：直接可点 -->
          <SidebarMenuButton
            v-if="!menu.children || menu.children.length === 0"
            :is-active="isActive(menu.path)"
            :tooltip="menu.name"
            class="h-9 text-sm"
            @click="handleSelect(menu)"
          >
            <IconifyIcon
              v-if="resolveIcon(menu.icon)"
              :icon="resolveIcon(menu.icon)"
            />
            <span>{{ menu.name }}</span>
          </SidebarMenuButton>

          <!-- 有子菜单：可折叠 -->
          <Collapsible
            v-else
            :default-open="isOpen(menu)"
            class="group/collapsible"
          >
            <CollapsibleTrigger as-child>
              <SidebarMenuButton
                :tooltip="menu.name"
                class="h-9 text-sm"
              >
                <IconifyIcon
                  v-if="resolveIcon(menu.icon)"
                  :icon="resolveIcon(menu.icon)"
                />
                <span>{{ menu.name }}</span>
                <IconifyIcon
                  class="ml-auto size-4 transition-transform group-data-[state=open]/collapsible:rotate-90"
                  icon="ep:arrow-right"
                />
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                <template v-for="child in menu.children" :key="child.path">
                  <!-- 叶子子项 -->
                  <SidebarMenuSubItem
                    v-if="!child.children || child.children.length === 0"
                  >
                    <SidebarMenuSubButton
                      :is-active="isActive(child.path)"
                      as="button"
                      class="w-full"
                      size="md"
                      @click="handleSelect(child)"
                    >
                      <span>{{ child.name }}</span>
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>

                  <!-- 三级：再嵌一层折叠 -->
                  <SidebarMenuSubItem v-else>
                    <Collapsible :default-open="isOpen(child)" class="group/sub">
                      <CollapsibleTrigger as-child>
                        <SidebarMenuSubButton
                          :is-active="isOpen(child)"
                          as="button"
                          class="w-full"
                          size="md"
                        >
                          <span>{{ child.name }}</span>
                          <IconifyIcon
                            class="ml-auto size-3.5 transition-transform group-data-[state=open]/sub:rotate-90"
                            icon="ep:arrow-right"
                          />
                        </SidebarMenuSubButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          <SidebarMenuSubItem
                            v-for="leaf in leafChildren(child)"
                            :key="leaf.path"
                          >
                            <SidebarMenuSubButton
                              :is-active="isActive(leaf.path)"
                              as="button"
                              class="w-full"
                              size="md"
                              @click="handleSelect(leaf)"
                            >
                              <span>{{ leaf.name }}</span>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </Collapsible>
                  </SidebarMenuSubItem>
                </template>
              </SidebarMenuSub>
            </CollapsibleContent>
          </Collapsible>

          <SidebarMenuBadge v-if="menu.badge">{{ menu.badge }}</SidebarMenuBadge>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroupContent>
  </SidebarGroup>
</template>

<style>
/*
 * 皮肤包会注入一份不带 layer 的 antd 基础样式（a { color: var(--ant-color-link) }），
 * 其优先级高于 Tailwind 工具类，会把侧栏文字全染成链接蓝。
 *
 * 这里不能用 scoped：父级按钮在 CollapsibleTrigger as-child 内部，拿不到 data-v 属性。
 * 因此挂在 .panda-sidebar-nav 容器下限定作用范围，按参考站的层级收色：
 *   父级/子项 = 次级灰蓝，当前项 = 主色（子项另有 10% 主色底），组标题更淡。
 */
.panda-sidebar-nav [data-sidebar='menu-button'] {
  font-weight: 400;
  color: hsl(var(--muted-foreground)) !important;
}

.panda-sidebar-nav [data-sidebar='menu-button']:hover {
  color: hsl(var(--foreground)) !important;
}

.panda-sidebar-nav [data-sidebar='menu-button'][data-active='true'] {
  font-weight: 500;
  color: hsl(var(--primary)) !important;
  background-color: hsl(var(--primary) / 8%);
}

.panda-sidebar-nav [data-sidebar='menu-sub-button'] {
  font-weight: 400;
  color: hsl(var(--muted-foreground)) !important;
}

.panda-sidebar-nav [data-sidebar='menu-sub-button']:hover {
  color: hsl(var(--foreground)) !important;
  background-color: hsl(var(--muted) / 70%);
}

.panda-sidebar-nav [data-sidebar='menu-sub-button'][data-active='true'] {
  font-weight: 500;
  color: hsl(var(--primary)) !important;
  background-color: hsl(var(--primary) / 10%);
}

.panda-sidebar-nav [data-sidebar='group-label'] {
  font-weight: 500;
  color: hsl(var(--muted-foreground) / 85%) !important;
  letter-spacing: normal;
}
</style>
