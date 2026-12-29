<script setup lang="ts">
import type { DateValue } from 'reka-ui';

import type { HTMLAttributes } from 'vue';

import { computed, ref } from 'vue';

import { CalendarDays, CircleX } from '@lucide/vue';
import { cn } from 'cn';
import dayjs from 'dayjs';

import { Button } from '../button';
import { Calendar } from '../calendar';
import { Input } from '../input';
import { Popover, PopoverContent, PopoverTrigger } from '../popover';
import { type DateLike, toDateString, toDateValue, todayValue } from './date-utils';

defineOptions({ inheritAttrs: false });

/**
 * 日期选择器，接口沿用 vben / antd 的 `DatePicker`：
 * `showTime` + `format`（显示）+ `valueFormat`（取值）+ `allowClear`。
 *
 * 值可以是字符串、`Date`、dayjs 或 reka 的 `DateValue`；对外只吐字符串，
 * 所以表单里不需要关心 `@internationalized/date`。
 */
const props = withDefaults(
  defineProps<{
    /** 显示格式，默认随 `showTime` 取 `YYYY-MM-DD` 或 `YYYY-MM-DD HH:mm:ss` */
    format?: string;
    /** 取值格式，默认与 `format` 一致 */
    valueFormat?: string;
    /** 是否带时间（24 小时制，允许到秒） */
    showTime?: boolean;
    /** 值为 dayjs 对象时返回 dayjs，默认返回字符串 */
    valueType?: 'dayjs' | 'string';
    placeholder?: string;
    allowClear?: boolean;
    disabled?: boolean;
    /** 星期与月份名称的语言 */
    locale?: string;
    class?: HTMLAttributes['class'];
  }>(),
  {
    showTime: false,
    valueType: 'string',
    allowClear: true,
    disabled: false,
    locale: 'zh-CN',
  },
);

const modelValue = defineModel<DateLike>();

const open = ref(false);

const displayFormat = computed(
  () => props.format ?? (props.showTime ? 'YYYY-MM-DD HH:mm:ss' : 'YYYY-MM-DD'),
);

const selected = computed(() => toDateValue(modelValue.value));

const text = computed(() => toDateString(modelValue.value, { valueFormat: displayFormat.value }));

const timeText = computed(() => {
  const normalized = toDateString(modelValue.value, { withTime: true });
  return normalized?.split(' ')[1] ?? '00:00:00';
});

function emitValue(value: DateLike) {
  modelValue.value =
    props.valueType === 'dayjs' && typeof value === 'string' ? dayjs(value) : value;
}

function onCalendarChange(value: DateValue | undefined) {
  const day = value ? value.toString() : undefined;
  if (!day) {
    emitValue(undefined);
    return;
  }
  emitValue(props.showTime ? `${day} ${timeText.value}` : day);
  if (!props.showTime) {
    open.value = false;
  }
}

function onTimeChange(value: number | string) {
  const time = String(value ?? '');
  const day = toDateString(modelValue.value, { valueFormat: 'YYYY-MM-DD' });
  if (time && day) {
    emitValue(`${day} ${time.length === 5 ? `${time}:00` : time}`);
  }
}

function clear() {
  emitValue(undefined);
}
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
            !modelValue && 'text-muted-foreground',
            props.class,
          )
        "
      >
        <CalendarDays class="size-4 shrink-0 opacity-60" />
        <span class="flex-1 truncate text-left">
          {{ text ?? placeholder ?? (showTime ? '请选择日期时间' : '请选择日期') }}
        </span>
        <CircleX
          v-if="allowClear && modelValue && !disabled"
          class="size-4 shrink-0 cursor-pointer opacity-50 hover:opacity-100"
          @click.stop.prevent="clear"
        />
      </Button>
    </PopoverTrigger>

    <PopoverContent align="start" class="w-auto p-0">
      <Calendar
        :locale="locale"
        :model-value="selected"
        :default-placeholder="todayValue()"
        @update:model-value="onCalendarChange"
      />

      <div v-if="showTime" class="flex items-center gap-2 border-t p-2">
        <span class="text-xs text-muted-foreground">时间</span>
        <Input
          class="h-8 w-32"
          :model-value="timeText"
          step="1"
          type="time"
          @update:model-value="onTimeChange"
        />
      </div>
    </PopoverContent>
  </Popover>
</template>
