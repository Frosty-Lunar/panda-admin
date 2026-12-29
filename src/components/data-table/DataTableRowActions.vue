<script setup lang="ts">
import type { Component } from 'vue';

import { computed, ref } from 'vue';

import { Ellipsis } from '@panda-core/icons';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import RowActionButton from './RowActionButton.vue';

/**
 * 行操作列：与参考站一致的图标按钮组。
 *
 * - 直接展示的操作用 28×28 幽灵图标按钮，悬停显示原生 title
 * - `overflow: true` 的收进右侧「更多」下拉
 * - `confirm` 给单条删除这类需要二次确认的操作，点击后弹气泡
 */
export interface RowAction {
  /** 唯一标识，v-for 的 key */
  key: string;
  /** 按钮文字，同时用于 title 与读屏 */
  label: string;
  /** 图标组件 */
  icon: Component;
  /** 危险操作，悬停变红；下拉项也用红色 */
  danger?: boolean;
  /** 为 false 时不渲染 */
  hidden?: boolean;
  disabled?: boolean;
  /** 收进「更多」下拉而不是直接展示 */
  overflow?: boolean;
  /** 下拉里在该项之前显示分隔线 */
  separator?: boolean;
  /**
   * 任意操作都可加确认；返回 false 表示取消。
   * 单条删除用气泡确认，与参考站行为一致。
   */
  confirm?: () => Promise<boolean | undefined>;
  onClick?: () => void;
}

const props = defineProps<{
  actions: RowAction[];
  class?: string;
}>();

/** 直接展示的图标按钮 */
const primaryActions = computed(() =>
  props.actions.filter((action) => !action.overflow && !action.hidden),
);

/** 收进下拉的操作 */
const overflowActions = computed(() =>
  props.actions.filter((action) => action.overflow && !action.hidden),
);

/** 气泡确认的开启状态，按 key 记录 */
const confirmOpen = ref<Record<string, boolean>>({});

function openConfirm(action: RowAction) {
  confirmOpen.value = { ...confirmOpen.value, [action.key]: true };
}

function closeConfirm(action: RowAction) {
  confirmOpen.value = { ...confirmOpen.value, [action.key]: false };
}

async function confirmAndRun(action: RowAction) {
  const ok = await action.confirm?.();
  if (ok === false) {
    return;
  }
  closeConfirm(action);
  action.onClick?.();
}

function run(action: RowAction) {
  if (action.confirm) {
    openConfirm(action);
    return;
  }
  action.onClick?.();
}
</script>

<template>
  <div :class="cn('flex items-center justify-center gap-1', props.class)">
    <template v-for="action in primaryActions" :key="action.key">
      <Popover
        v-if="action.confirm"
        :open="!!confirmOpen[action.key]"
        @update:open="
          (value: boolean) => (confirmOpen[action.key] = value)
        "
      >
        <PopoverTrigger as-child>
          <RowActionButton
            :danger="action.danger"
            :disabled="action.disabled"
            :label="action.label"
            @click="run(action)"
          >
            <component :is="action.icon" />
          </RowActionButton>
        </PopoverTrigger>
        <PopoverContent align="center" class="w-56 p-3" side="top">
          <p class="text-sm">{{ action.label }}</p>
          <div class="mt-3 flex justify-end gap-2">
            <Button
              class="h-7 px-2 text-xs"
              size="xs"
              variant="outline"
              @click="closeConfirm(action)"
            >
              取消
            </Button>
            <Button
              class="h-7 px-2 text-xs"
              size="xs"
              variant="destructive"
              @click="confirmAndRun(action)"
            >
              确认
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      <RowActionButton
        v-else
        :danger="action.danger"
        :disabled="action.disabled"
        :label="action.label"
        @click="run(action)"
      >
        <component :is="action.icon" />
      </RowActionButton>
    </template>

    <DropdownMenu v-if="overflowActions.length">
      <DropdownMenuTrigger as-child>
        <RowActionButton label="更多操作">
          <Ellipsis />
        </RowActionButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" class="w-44">
        <template v-for="action in overflowActions" :key="action.key">
          <DropdownMenuSeparator v-if="action.separator" />
          <DropdownMenuItem
            :class="action.danger && 'text-destructive focus:text-destructive'"
            @select="run(action)"
          >
            <component :is="action.icon" class="size-3.5" />
            {{ action.label }}
          </DropdownMenuItem>
        </template>
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</template>
