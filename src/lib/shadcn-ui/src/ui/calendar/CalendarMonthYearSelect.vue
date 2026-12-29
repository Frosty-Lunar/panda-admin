<script setup lang="ts">
import type { DateValue } from 'reka-ui';

import { computed } from 'vue';

import { cn } from 'cn';
import { useDateFormatter } from 'reka-ui';
import { createYear, createYearRange, toDate } from 'reka-ui/date';

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../select';

/**
 * 日历头部的年月快选。
 *
 * registry 版用 `NativeSelect`（原生 `<select>`）实现，这里换成 shadcn `Select`。
 * 只做「跳到某年某月」，具体日期仍由日历网格点选；改年时保留原月日，改月时保留原年月。
 */
const props = withDefaults(
  defineProps<{
    /** 当前展示的月份，来自 CalendarRoot 的 slot prop */
    date: DateValue;
    locale?: string;
    /** 年份列表向过去/未来各展开多少年 */
    yearSpan?: number;
    class?: any;
  }>(),
  {
    locale: 'zh-CN',
    yearSpan: 100,
  },
);

const emit = defineEmits<{
  'update:date': [value: DateValue];
}>();

const formatter = useDateFormatter(props.locale);

const months = computed(() => createYear({ dateObj: props.date }));

const years = computed(() =>
  createYearRange({
    end: props.date.cycle('year', props.yearSpan),
    start: props.date.cycle('year', -props.yearSpan),
  }),
);

const monthLabel = (month: DateValue) =>
  formatter.custom(toDate(month), { month: 'long' });

/** 只切月份，日与年保持不变（31 号跳到 2 月由 reka 负责收敛） */
function selectMonth(value: unknown) {
  const month = Number(value);
  if (Number.isFinite(month) && month !== props.date.month) {
    emit('update:date', props.date.set({ month }));
  }
}

function selectYear(value: unknown) {
  const year = Number(value);
  if (Number.isFinite(year) && year !== props.date.year) {
    emit('update:date', props.date.set({ year }));
  }
}

const triggerClass = 'h-7 w-auto gap-1 border-0 bg-transparent px-1.5 text-sm font-medium shadow-none hover:bg-accent focus-visible:ring-1';
</script>

<template>
  <div :class="cn('flex items-center gap-1', props.class)">
    <Select
      :model-value="String(date.month)"
      @update:model-value="selectMonth"
    >
      <SelectTrigger :class="triggerClass" size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent class="max-h-64">
        <SelectGroup>
          <SelectItem
            v-for="month in months"
            :key="month.toString()"
            :value="String(month.month)"
          >
            {{ monthLabel(month) }}
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>

    <Select
      :model-value="String(date.year)"
      @update:model-value="selectYear"
    >
      <SelectTrigger :class="triggerClass" size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent class="max-h-64">
        <SelectGroup>
          <SelectItem
            v-for="year in years"
            :key="year.toString()"
            :value="String(year.year)"
          >
            {{ year.year }}
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  </div>
</template>
