<script setup lang="ts">
import type { HTMLAttributes } from 'vue';

import { ref } from 'vue';

import { ChevronDown } from '@panda-core/icons';
import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  FieldGroup,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

/**
 * 查询条件按容器宽度自适应分列，操作按钮在宽屏占右侧四分之一。
 *
 * 字段为 shadcn-vue FieldGroup 网格：1 → 2 → 3 → 4 列随容器增长，
 * 按钮与字段同排，窄屏才落到下一行铺满。页面可用 `contentClass` 覆盖列数。
 */
const props = withDefaults(
  defineProps<{
    class?: HTMLAttributes['class'];
    /** 可追加到字段换行容器的布局类 */
    contentClass?: HTMLAttributes['class'];
    /** 是否允许收起筛选表单 */
    collapsible?: boolean;
    /** 可折叠筛选区的初始展开状态 */
    defaultOpen?: boolean;
    /** 折叠标题，未设置时使用默认文案 */
    title?: string;
    /** 基础视图展示页面默认查询字段，高级视图展示自定义条件构建器 */
    viewMode?: 'advanced' | 'basic';
  }>(),
  {
    class: '',
    collapsible: false,
    contentClass: '',
    defaultOpen: true,
    title: '查询条件',
    viewMode: 'basic',
  },
);

const emit = defineEmits<{
  reset: [];
  search: [];
}>();

const open = ref(props.defaultOpen);
</script>

<template>
  <div
    :class="
      cn(
        '@container/data-filter flex min-w-0 flex-col gap-3 rounded-md border border-border bg-background p-2',
        props.class,
      )
    "
    :aria-label="props.title"
    data-data-table-filter
    :data-filter-view-mode="props.viewMode"
    role="search"
  >
    <form class="flex min-w-0 flex-col gap-3" @submit.prevent="emit('search')">
      <Collapsible v-model:open="open">
        <div
          v-if="$slots.header || props.collapsible"
          class="flex min-w-0 flex-wrap items-center justify-between gap-2"
        >
          <div class="min-w-0 flex-1">
            <slot name="header">
              <div class="flex min-w-0 items-center gap-2">
                <h2 class="text-sm font-semibold text-foreground">
                  {{ props.title }}
                </h2>
                <span class="text-xs text-muted-foreground">
                  筛选后点击查询
                </span>
              </div>
            </slot>
          </div>
          <CollapsibleTrigger v-if="props.collapsible" as-child>
            <Button
              :aria-label="open ? '收起查询条件' : '展开查询条件'"
              :aria-expanded="open"
              class="h-8 shrink-0 px-2.5 text-xs text-muted-foreground"
              size="sm"
              type="button"
              variant="ghost"
            >
              {{ open ? '收起' : '展开' }}
              <ChevronDown
                class="transition-transform"
                :class="{ 'rotate-180': open }"
              />
            </Button>
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent class="mt-3">
          <div
            class="flex min-w-0 flex-col items-start gap-2 @5xl/data-filter:flex-row"
            data-filter-body
          >
            <FieldGroup
              v-if="props.viewMode === 'basic'"
              :class="
                cn(
                  'grid min-w-0 flex-1 grid-cols-1 gap-2 @2xl/data-filter:grid-cols-2 @4xl/data-filter:grid-cols-3 @6xl/data-filter:grid-cols-4',
                  props.contentClass,
                )
              "
              data-filter-content
            >
              <slot />
            </FieldGroup>
            <div v-else class="min-w-0 flex-1" data-filter-content>
              <slot name="advanced" />
            </div>

            <div
              class="flex w-full min-w-0 shrink-0 flex-wrap items-center justify-end gap-2 @5xl/data-filter:w-1/4"
              data-filter-actions
            >
              <slot name="actions">
                <Button
                  class="h-9 flex-1 px-3 text-muted-foreground @5xl/data-filter:flex-none"
                  type="button"
                  variant="outline"
                  @click="emit('reset')"
                >
                  重置
                </Button>
                <Button
                  class="h-9 flex-1 px-3 @5xl/data-filter:flex-none"
                  type="submit"
                >
                  查询
                </Button>
              </slot>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </form>
  </div>
</template>
