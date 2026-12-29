<script setup lang="ts">
import type { DateValue, RangeCalendarRootEmits, RangeCalendarRootProps } from 'reka-ui';

import type { HTMLAttributes } from 'vue';

import { getLocalTimeZone, today } from '@internationalized/date';
import { ChevronLeft, ChevronRight } from '@lucide/vue';
import { reactiveOmit, useVModel } from '@vueuse/core';
import { cn } from 'cn';
import {
  RangeCalendarCell,
  RangeCalendarCellTrigger,
  RangeCalendarGrid,
  RangeCalendarGridBody,
  RangeCalendarGridHead,
  RangeCalendarGridRow,
  RangeCalendarHeadCell,
  RangeCalendarHeader,
  RangeCalendarHeading,
  RangeCalendarNext,
  RangeCalendarPrev,
  RangeCalendarRoot,
  useForwardPropsEmits,
} from 'reka-ui';

import { buttonVariants } from '../button';

const props = withDefaults(
  defineProps<RangeCalendarRootProps & { class?: HTMLAttributes['class'] }>(),
  {
    modelValue: undefined,
    numberOfMonths: 2,
  },
)
const emits = defineEmits<RangeCalendarRootEmits>()

const delegatedProps = reactiveOmit(props, 'class')

const placeholder = useVModel(props, 'placeholder', emits, {
  passive: true,
  defaultValue: props.defaultPlaceholder ?? today(getLocalTimeZone()),
}) as any

const forwarded = useForwardPropsEmits(delegatedProps, emits)

const cellClass = cn(
  buttonVariants({ variant: 'ghost' }),
  'size-8 cursor-default p-0 font-normal aria-selected:opacity-100',
  '[&[data-today]:not([data-selected])]:bg-accent [&[data-today]:not([data-selected])]:text-accent-foreground',
  'data-[selected]:bg-primary/15 data-[selected]:text-foreground',
  'data-[selection-start]:bg-primary data-[selection-start]:text-primary-foreground',
  'data-[selection-end]:bg-primary data-[selection-end]:text-primary-foreground',
  'data-[disabled]:text-muted-foreground data-[disabled]:opacity-50',
  'data-[unavailable]:text-destructive-foreground data-[unavailable]:line-through',
  'data-[outside-view]:text-muted-foreground',
)

const navButtonClass = cn(
  buttonVariants({ variant: 'ghost' }),
  'size-7 bg-transparent p-0 opacity-50 hover:opacity-100',
)
</script>

<template>
  <RangeCalendarRoot
    v-slot="{ grid, weekDays }"
    v-bind="forwarded"
    v-model:placeholder="placeholder"
    data-slot="range-calendar"
    :class="cn('p-3', props.class)"
  >
    <RangeCalendarHeader class="relative flex w-full items-center justify-center pt-1">
      <RangeCalendarHeading class="text-sm font-medium" />

      <nav class="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between">
        <RangeCalendarPrev class="absolute left-1" :class="[navButtonClass]">
          <ChevronLeft class="size-4" />
        </RangeCalendarPrev>
        <RangeCalendarNext class="absolute right-1" :class="[navButtonClass]">
          <ChevronRight class="size-4" />
        </RangeCalendarNext>
      </nav>
    </RangeCalendarHeader>

    <div class="mt-4 flex flex-col gap-y-4 sm:flex-row sm:gap-x-4 sm:gap-y-0">
      <RangeCalendarGrid
        v-for="month in grid"
        :key="month.value.toString()"
        class="w-full border-collapse"
      >
        <RangeCalendarGridHead>
          <RangeCalendarGridRow class="mt-2 flex w-full">
            <RangeCalendarHeadCell
              v-for="day in weekDays"
              :key="day"
              class="text-muted-foreground flex-1 rounded-md pb-1 text-center text-[0.8rem] font-normal"
            >
              {{ day }}
            </RangeCalendarHeadCell>
          </RangeCalendarGridRow>
        </RangeCalendarGridHead>
        <RangeCalendarGridBody>
          <RangeCalendarGridRow
            v-for="(weekDates, index) in month.rows"
            :key="`weekDate-${index}`"
            class="mt-2 flex w-full"
          >
            <RangeCalendarCell
              v-for="weekDate in weekDates"
              :key="weekDate.toString()"
              :date="weekDate"
              class="relative flex-1 p-0 text-center text-sm focus-within:relative focus-within:z-20"
            >
              <RangeCalendarCellTrigger
                :day="weekDate as DateValue"
                :month="month.value"
                :class="cellClass"
              />
            </RangeCalendarCell>
          </RangeCalendarGridRow>
        </RangeCalendarGridBody>
      </RangeCalendarGrid>
    </div>
  </RangeCalendarRoot>
</template>
