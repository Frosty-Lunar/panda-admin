<script setup lang="ts">
import type { CalendarHeadingProps } from "reka-ui"

import type { HTMLAttributes } from "vue"

import { reactiveOmit } from "@vueuse/core"
import { cn } from "cn"
import { CalendarHeading, useForwardProps } from "reka-ui"

defineOptions({
  inheritAttrs: false,
})

const props = defineProps<CalendarHeadingProps & { class?: HTMLAttributes["class"] }>()

const delegatedProps = reactiveOmit(props, "class")

const forwardedProps = useForwardProps(delegatedProps)
</script>

<template>
  <CalendarHeading
    v-slot="{ headingValue }"
    data-slot="calendar-heading"
    :class="cn('text-sm font-medium', props.class)"
    v-bind="forwardedProps"
  >
    <slot :heading-value="headingValue">
      {{ headingValue }}
    </slot>
  </CalendarHeading>
</template>
