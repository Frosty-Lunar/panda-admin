<script setup lang="ts">
import type { DateValue } from 'reka-ui';

import type { HTMLAttributes } from 'vue';

import { computed, ref } from 'vue';

import { CalendarDays, CircleX } from '@lucide/vue';
import { cn } from 'cn';

import { Button } from '../button';
import { RangeCalendar } from '../calendar';
import { Input } from '../input';
import { Popover, PopoverContent, PopoverTrigger } from '../popover';
import {
  type DateLike,
  type DatePreset,
  presetRanges,
  resolvePresetRange,
  toDateString,
  toDateValue,
  todayValue,
} from './date-utils';

defineOptions({ inheritAttrs: false });

/**
 * 日期范围选择器，接口沿用 vben / antd 的 `RangePicker`：
 * `showTime` + `format`（显示）+ `valueFormat`（取值）+ `allowClear` + `presets`。
 *
 * `presets` 与 `getRangePickerDefaultProps()` 的形态一致（`() => [Dayjs, Dayjs]`），
 * 所以那些页面可以原样把 props 传进来。
 */
const props = withDefaults(
  defineProps<{
    format?: string;
    valueFormat?: string;
    showTime?: boolean;
    placeholder?: [string, string] | string;
    allowClear?: boolean;
    disabled?: boolean;
    /** 是否显示快捷范围 */
    showPresets?: boolean;
    /** 同时显示几个月 */
    numberOfMonths?: number;
    /** 自定义快捷范围，传了就替换默认的今天/近 7 天/近 30 天 */
    presets?: DatePreset[];
    /** 星期与月份名称的语言 */
    locale?: string;
    class?: HTMLAttributes['class'];
  }>(),
  {
    showTime: false,
    allowClear: true,
    disabled: false,
    showPresets: true,
    numberOfMonths: 2,
    locale: 'zh-CN',
  },
);

export interface DateRangeValue {
  end?: string;
  start?: string;
}

/** 值形态与筛选上下文一致：{ start, end } 都是字符串 */
const modelValue = defineModel<DateRangeValue>();

const open = ref(false);

const displayFormat = computed(
  () => props.format ?? (props.showTime ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD'),
);

const pickFormat = computed(() => props.valueFormat ?? displayFormat.value);

const rangeValue = computed(() => {
  const start = toDateValue(modelValue.value?.start);
  const end = toDateValue(modelValue.value?.end);
  return start && end ? { start, end } : undefined;
});

const startTime = computed(
  () => toDateString(modelValue.value?.start, { withTime: true })?.split(' ')[1] ?? '00:00:00',
);
const endTime = computed(
  () => toDateString(modelValue.value?.end, { withTime: true })?.split(' ')[1] ?? '23:59:59',
);

function onRangeChange(value: { end?: DateValue; start?: DateValue }) {
  const start = toDateString(value?.start as DateLike, { valueFormat: pickFormat.value });
  const end = toDateString(value?.end as DateLike, { valueFormat: pickFormat.value });
  // 只点了开始日期时也要落值，否则用户关掉弹层就丢了选择
  if (!start && !end) {
    modelValue.value = undefined;
    return;
  }
  const withTimes = (day: string | undefined, time: string) =>
    day && props.showTime ? `${day} ${time}` : day;
  modelValue.value = {
    start: withTimes(start, startTime.value),
    end: withTimes(end, endTime.value),
  };
  if (start && end && !props.showTime) {
    open.value = false;
  }
}

function onTimeChange(which: 'end' | 'start', value: number | string) {
  const time = String(value ?? '');
  if (!time || !modelValue.value) {
    return;
  }
  const normalized = time.length === 5 ? `${time}:00` : time;
  const day = toDateString(modelValue.value[which], { valueFormat: 'YYYY-MM-DD' });
  modelValue.value = {
    ...modelValue.value,
    [which]: day ? `${day} ${normalized}` : undefined,
  };
}

function applyPreset(preset: DatePreset) {
  const { start, end } = resolvePresetRange(preset.value(), {
    valueFormat: pickFormat.value,
    withTime: props.showTime,
  });
  modelValue.value = { start, end };
  open.value = false;
}

function clear() {
  modelValue.value = undefined;
}

const presetList = computed<DatePreset[]>(
  () => props.presets ?? presetRanges({ last30: '近 30 天', last7: '近 7 天', today: '今天' }),
);

const triggerLabel = computed(() => {
  const start = toDateString(modelValue.value?.start, { valueFormat: displayFormat.value });
  const end = toDateString(modelValue.value?.end, { valueFormat: displayFormat.value });
  if (start && end) {
    return `${start} ~ ${end}`;
  }
  const [startHint, endHint] = Array.isArray(props.placeholder)
    ? props.placeholder
    : [props.placeholder ?? '开始日期', props.placeholder ?? '结束日期'];
  return start ? `${start} ~ ${endHint}` : `${startHint} ~ ${endHint}`;
});
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <Button
        v-bind="$attrs"
        variant="outline"
        :disabled="disabled"
        :class="
          cn(
            'h-8 w-full justify-start gap-2 px-2 font-normal',
            !modelValue?.start && 'text-muted-foreground',
            props.class,
          )
        "
      >
        <CalendarDays class="size-4 shrink-0 opacity-60" />
        <span class="flex-1 truncate text-left">{{ triggerLabel }}</span>
        <CircleX
          v-if="allowClear && modelValue?.start && !disabled"
          class="size-4 shrink-0 cursor-pointer opacity-50 hover:opacity-100"
          @click.stop.prevent="clear"
        />
      </Button>
    </PopoverTrigger>

    <PopoverContent align="start" class="w-auto p-0">
      <div class="flex">
        <div
          v-if="showPresets && presetList.length > 0"
          class="flex w-24 shrink-0 flex-col gap-1 overflow-y-auto border-r p-2"
        >
          <Button
            v-for="preset in presetList"
            :key="preset.label"
            class="justify-start px-2 font-normal"
            size="sm"
            variant="ghost"
            @click="applyPreset(preset)"
          >
            {{ preset.label }}
          </Button>
        </div>

        <div>
          <RangeCalendar
            :default-placeholder="todayValue()"
            :locale="locale"
            :model-value="rangeValue"
            :number-of-months="numberOfMonths"
            @update:model-value="onRangeChange"
          />

          <div v-if="showTime" class="flex items-center gap-2 border-t p-2">
            <span class="text-xs text-muted-foreground">起止</span>
            <Input
              class="h-8 w-28"
              :model-value="startTime"
              step="1"
              type="time"
              @update:model-value="onTimeChange('start', $event)"
            />
            <span class="text-xs text-muted-foreground">~</span>
            <Input
              class="h-8 w-28"
              :model-value="endTime"
              step="1"
              type="time"
              @update:model-value="onTimeChange('end', $event)"
            />
          </div>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
