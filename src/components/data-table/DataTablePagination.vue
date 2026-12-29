<script setup lang="ts" generic="TData extends RowData">
import type { RowData } from '@tanstack/vue-table';

import type { HTMLAttributes } from 'vue';

import type { AppTable } from './app-table';

import { computed, ref, watch } from 'vue';

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Maximize,
} from '@panda-core/icons';
import {
  Button,
  Field,
  FieldContent,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

/**
 * 分页条：与参考站一致，整行右对齐。
 *
 * 「共 N 条」+ 每页条数下拉 + 首/上页 + 页码输入框 + 下/末页 + 全屏。
 * 页码是输入框，可直接输入跳转（参考站同样如此）。
 */
const props = defineProps<{
  table: AppTable<TData>;
  total: number | string;
  loading?: boolean;
  class?: HTMLAttributes['class'];
  pageSizes?: number[];
  /** 是否显示全屏按钮，默认显示 */
  showFullscreen?: boolean;
}>();

const sizes = computed(() => props.pageSizes ?? [10, 20, 50, 100]);

const pageSize = computed(() => props.table.atoms.pagination.get().pageSize);

const pageIndex = computed(() => props.table.atoms.pagination.get().pageIndex);
const pageCount = computed(() => Math.max(1, props.table.getPageCount()));

const canPrev = computed(
  () => props.table.getCanPreviousPage() && !props.loading,
);
const canNext = computed(() => props.table.getCanNextPage() && !props.loading);

/** 页码输入框的草稿，回车或失焦时跳转 */
const pageInput = ref(String(pageIndex.value + 1));

watch(pageIndex, (value) => {
  pageInput.value = String(value + 1);
});

function commitPage() {
  const next = Number(pageInput.value);
  if (!Number.isFinite(next) || next < 1 || next > pageCount.value) {
    pageInput.value = String(pageIndex.value + 1);
    return;
  }
  props.table.setPageIndex(next - 1);
}

function selectPageSize(value: any) {
  props.table.setPageSize(Number(value));
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    void document.exitFullscreen();
    return;
  }
  // 优先全屏整张表格（含工具栏与分页），退化到整页
  const target =
    document.querySelector('[data-table-root]') ?? document.documentElement;
  void (target as HTMLElement).requestFullscreen();
}
</script>

<template>
  <div
    :class="
      cn(
        'flex min-w-0 flex-wrap items-center justify-end gap-2 text-sm',
        $props.class,
      )
    "
  >
    <span class="text-muted-foreground">共 {{ Number(total) }} 条</span>

    <!-- 每页条数 -->
    <Select
      :model-value="String(pageSize)"
      @update:model-value="selectPageSize"
    >
      <SelectTrigger class="h-8 w-27 px-2 text-sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem v-for="size in sizes" :key="size" :value="String(size)">
            {{ size }} 条/页
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>

    <nav class="flex items-center gap-1" aria-label="分页">
      <Button
        :disabled="!canPrev"
        aria-label="首页"
        class="size-8 text-muted-foreground"
        size="icon-sm"
        variant="ghost"
        @click="table.setPageIndex(0)"
      >
        <ChevronsLeft />
      </Button>
      <Button
        :disabled="!canPrev"
        aria-label="上一页"
        class="size-8 text-muted-foreground"
        size="icon-sm"
        variant="ghost"
        @click="table.previousPage()"
      >
        <ChevronLeft />
      </Button>

      <!-- 页码输入框：与参考站一致，可直接跳转 -->
      <Field
        class="h-8 w-auto flex-row flex-nowrap items-center gap-0.5 rounded-md bg-muted px-1 text-sm text-muted-foreground"
        orientation="horizontal"
      >
        <FieldLabel class="sr-only" for="data-table-page-input">
          页码
        </FieldLabel>
        <FieldContent class="w-10 flex-none gap-0">
          <Input
            id="data-table-page-input"
            v-model="pageInput"
            class="h-7 w-10 appearance-none border-0 bg-transparent p-0 text-center text-sm text-foreground tabular-nums shadow-none focus-visible:ring-0"
            inputmode="numeric"
            type="text"
            @blur="commitPage"
            @keydown.enter.prevent="commitPage"
          />
        </FieldContent>
        <span class="pr-1">/ {{ pageCount }}</span>
      </Field>

      <Button
        :disabled="!canNext"
        aria-label="下一页"
        class="size-8 text-muted-foreground"
        size="icon-sm"
        variant="ghost"
        @click="table.nextPage()"
      >
        <ChevronRight />
      </Button>
      <Button
        :disabled="!canNext"
        aria-label="末页"
        class="size-8 text-muted-foreground"
        size="icon-sm"
        variant="ghost"
        @click="table.setPageIndex(pageCount - 1)"
      >
        <ChevronsRight />
      </Button>
    </nav>

    <Button
      v-if="showFullscreen !== false"
      aria-label="全屏"
      class="size-8 text-muted-foreground"
      size="icon-sm"
      variant="ghost"
      @click="toggleFullscreen"
    >
      <Maximize />
    </Button>
  </div>
</template>
