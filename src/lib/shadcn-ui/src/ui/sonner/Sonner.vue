<script lang="ts" setup>
import type { ToasterProps } from 'vue-sonner';

import { Toaster as Sonner } from 'vue-sonner';

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
  XIcon,
} from '@lucide/vue';
import { cn } from 'cn';

/**
 * shadcn 版 Toaster。
 *
 * 注意：这里**不能**再写 `v-bind="props"`，否则会把上面显式绑定的 `class` / `style`
 * 以及 sonner 内部依赖的 `duration` 传递顺序打乱，导致 `toast.loading` 的
 * `duration` 被忽略、提示条永不消失。改为逐项透传。
 */
const props = withDefaults(
  defineProps<{
    class?: any;
    position?: ToasterProps['position'];
    richColors?: boolean;
    duration?: number;
    closeButton?: boolean;
    expand?: boolean;
    offset?: number | string;
    visibleToasts?: number;
  }>(),
  {
    position: 'bottom-right',
    richColors: true,
    duration: 3000,
    closeButton: false,
    expand: false,
    visibleToasts: 3,
  },
);
</script>

<template>
  <Sonner
    :class="cn('toaster group', props.class)"
    :close-button="props.closeButton"
    :duration="props.duration"
    :expand="props.expand"
    :offset="props.offset"
    :position="props.position"
    :rich-colors="props.richColors"
    :visible-toasts="props.visibleToasts"
    :style="{
      '--normal-bg': 'var(--popover)',
      '--normal-text': 'var(--popover-foreground)',
      '--normal-border': 'var(--border)',
      '--border-radius': 'var(--radius)',
    }"
  >
    <template #success-icon>
      <CircleCheckIcon class="size-4" />
    </template>
    <template #info-icon>
      <InfoIcon class="size-4" />
    </template>
    <template #warning-icon>
      <TriangleAlertIcon class="size-4" />
    </template>
    <template #error-icon>
      <OctagonXIcon class="size-4" />
    </template>
    <template #loading-icon>
      <div>
        <Loader2Icon class="size-4 animate-spin" />
      </div>
    </template>
    <template #close-icon>
      <XIcon class="size-4" />
    </template>
  </Sonner>
</template>
