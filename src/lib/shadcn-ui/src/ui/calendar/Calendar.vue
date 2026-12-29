<script setup lang="ts">
import type { CalendarRootEmits, CalendarRootProps, DateValue } from "reka-ui"

import type { HTMLAttributes } from "vue"

import { getLocalTimeZone, today } from "@internationalized/date"
import { reactiveOmit, useVModel } from "@vueuse/core"
import { cn } from "cn"
import { CalendarRoot, useForwardPropsEmits } from "reka-ui"

import CalendarCell from "./CalendarCell.vue"
import CalendarCellTrigger from "./CalendarCellTrigger.vue"
import CalendarGrid from "./CalendarGrid.vue"
import CalendarGridBody from "./CalendarGridBody.vue"
import CalendarGridHead from "./CalendarGridHead.vue"
import CalendarGridRow from "./CalendarGridRow.vue"
import CalendarHeadCell from "./CalendarHeadCell.vue"
import CalendarHeader from "./CalendarHeader.vue"
import CalendarHeading from "./CalendarHeading.vue"
import CalendarMonthYearSelect from "./CalendarMonthYearSelect.vue"
import CalendarNextButton from "./CalendarNextButton.vue"
import CalendarPrevButton from "./CalendarPrevButton.vue"

const props = withDefaults(
  defineProps<
    {
      class?: HTMLAttributes["class"]
      /** 用年/月下拉快跳，默认开启 */
      showMonthYearSelect?: boolean
    } & CalendarRootProps
  >(),
  {
    modelValue: undefined,
    showMonthYearSelect: true,
  },
)
const emits = defineEmits<CalendarRootEmits>()

const delegatedProps = reactiveOmit(props, "class", "showMonthYearSelect")

const placeholder = useVModel(props, "placeholder", emits, {
  passive: true,
  defaultValue: props.defaultPlaceholder ?? today(getLocalTimeZone()),
}) as any

const forwarded = useForwardPropsEmits(delegatedProps, emits)

/** 年月快选只改展示的月份，不碰已选值 */
function setPlaceholder(value: DateValue) {
  placeholder.value = value
}
</script>

<template>
  <CalendarRoot
    v-slot="{ date, grid, weekDays }"
    v-bind="forwarded"
    v-model:placeholder="placeholder"
    data-slot="calendar"
    :class="cn('p-3', props.class)"
  >
    <CalendarHeader>
      <template v-if="showMonthYearSelect">
        <CalendarMonthYearSelect
          :date="date"
          :locale="locale"
          @update:date="setPlaceholder"
        />
        <!-- 视觉上换成下拉，但保留 a11y 的标题文本 -->
        <CalendarHeading class="sr-only" />
      </template>
      <CalendarHeading v-else />

      <nav
        class="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between"
      >
        <CalendarPrevButton />
        <CalendarNextButton />
      </nav>
    </CalendarHeader>

    <div class="mt-4 flex flex-col gap-y-4 sm:flex-row sm:gap-x-4 sm:gap-y-0">
      <CalendarGrid v-for="month in grid" :key="month.value.toString()">
        <CalendarGridHead>
          <CalendarGridRow>
            <CalendarHeadCell v-for="day in weekDays" :key="day">
              {{ day }}
            </CalendarHeadCell>
          </CalendarGridRow>
        </CalendarGridHead>
        <CalendarGridBody>
          <CalendarGridRow
            v-for="(weekDates, index) in month.rows"
            :key="`weekDate-${index}`"
            class="mt-2 w-full"
          >
            <CalendarCell
              v-for="weekDate in weekDates"
              :key="weekDate.toString()"
              :date="weekDate"
            >
              <CalendarCellTrigger :day="weekDate" :month="month.value" />
            </CalendarCell>
          </CalendarGridRow>
        </CalendarGridBody>
      </CalendarGrid>
    </div>
  </CalendarRoot>
</template>
