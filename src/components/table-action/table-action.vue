<script setup lang="ts">
import type { ActionItem } from './typing';

import { computed } from 'vue';

import { useAccess } from '@panda/access';
import { IconifyIcon } from '@panda/icons';
import { isBoolean, isFunction } from '@panda/utils';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@panda-core/shadcn-ui';

import { confirm } from '#/composables/use-confirm';

/**
 * 表格行内 / 工具栏操作按钮组。
 *
 * 取代 antd 版：`Space` → flex 容器，`Tooltip` / `Dropdown` / `Popconfirm` 换成 shadcn 对应件，
 * `Popconfirm` 用项目已有的 `confirm()` 命令式确认框实现，调用侧 props 不用改。
 *
 * `icon` 允许两种写法：iconify 字符串（`'lucide:plus'`，老页面在用）
 * 或组件（`SquarePen`），后者更利于 tree-shaking。
 */
const props = defineProps({
  actions: {
    type: Array as () => ActionItem[],
    default: () => [],
  },
  dropDownActions: {
    type: Array as () => ActionItem[],
    default: () => [],
  },
  divider: {
    type: Boolean,
    default: true,
  },
});

const { hasAccessByCodes } = useAccess();

function isIfShow(action: ActionItem): boolean {
  const { ifShow } = action;
  let show = true;
  if (isBoolean(ifShow)) {
    show = ifShow;
  }
  if (isFunction(ifShow)) {
    show = ifShow(action);
  }
  if (show) {
    show =
      hasAccessByCodes(action.auth || []) || (action.auth || []).length === 0;
  }
  return show;
}

const getActions = computed(() =>
  (props.actions || []).filter((action: ActionItem) => isIfShow(action)),
);

const getDropdownList = computed(() =>
  (props.dropDownActions || []).filter((action: ActionItem) =>
    isIfShow(action),
  ),
);

/** 图标既可以是 iconify 名称，也可以是组件 */
function isIconString(icon: unknown): icon is string {
  return typeof icon === 'string';
}

function actionVariant(
  action: ActionItem,
): 'default' | 'ghost' | 'link' | 'outline' {
  switch (action.type) {
    case 'primary':
    case 'default': {
      return 'default';
    }
    case 'dashed':
    case 'default' as never: {
      return 'outline';
    }
    case 'link':
    case 'text': {
      return 'ghost';
    }
    default: {
      return 'ghost';
    }
  }
}

function actionSize(action: ActionItem): 'default' | 'sm' | 'xs' {
  if (action.size === 'large') return 'default';
  if (action.size === 'middle') return 'default';
  return 'sm';
}

function tooltipText(action: ActionItem): string | undefined {
  const { tooltip } = action;
  if (!tooltip) return undefined;
  return typeof tooltip === 'string' ? tooltip : tooltip.title;
}

async function runAction(action: ActionItem) {
  const { popConfirm } = action;
  if (!popConfirm) {
    action.onClick?.();
    return;
  }

  const confirmed = await confirm({
    title: popConfirm.title,
    okText: popConfirm.okText,
    cancelText: popConfirm.cancelText,
    danger: action.danger,
  });
  if (confirmed) {
    popConfirm.confirm();
  } else {
    popConfirm.cancel?.();
  }
}

function actionKey(action: ActionItem, index: number) {
  return `${action.label ?? ''}-${String(action.type ?? '')}-${index}`;
}
</script>

<template>
  <TooltipProvider :delay-duration="200">
    <div class="table-actions flex min-w-0 flex-wrap items-center gap-2">
      <Tooltip
        v-for="(action, index) in getActions"
        :key="actionKey(action, index)"
      >
        <TooltipTrigger as-child>
          <Button
            :disabled="action.disabled"
            :size="actionSize(action)"
            :variant="actionVariant(action)"
            :class="[
              action.danger && 'text-destructive hover:text-destructive',
            ]"
            @click="runAction(action)"
          >
            <template v-if="action.icon">
              <IconifyIcon
                v-if="isIconString(action.icon)"
                :icon="action.icon"
                class="size-4"
              />
              <component :is="action.icon" v-else class="size-4" />
            </template>
            <span v-if="action.label">{{ action.label }}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent v-if="tooltipText(action)">
          {{ tooltipText(action) }}
        </TooltipContent>
      </Tooltip>

      <DropdownMenu v-if="getDropdownList.length > 0">
        <DropdownMenuTrigger as-child>
          <Button size="sm" variant="ghost">
            {{ $t('common.more') }}
            <IconifyIcon class="size-3.5" icon="lucide:chevron-down" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <template
            v-for="(action, index) in getDropdownList"
            :key="actionKey(action, index)"
          >
            <DropdownMenuSeparator v-if="action.divider && index > 0" />
            <DropdownMenuItem
              :disabled="action.disabled"
              :class="
                action.danger
                  ? 'text-destructive focus:text-destructive'
                  : undefined
              "
              @select="runAction(action)"
            >
              <IconifyIcon
                v-if="isIconString(action.icon)"
                :icon="action.icon"
                class="size-4"
              />
              <component
                :is="action.icon"
                v-else-if="action.icon"
                class="size-4"
              />
              {{ action.label }}
            </DropdownMenuItem>
          </template>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </TooltipProvider>
</template>
