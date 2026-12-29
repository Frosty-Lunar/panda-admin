<script lang="ts" setup>
import type { NotificationApi } from '#/api/notification';

import { computed } from 'vue';

import { NOTIFICATION_DICT_TYPE } from '#/constants/notification-dict';
import { getDictOptions } from '#/utils/dict';

interface Props {
  value?: NotificationApi.NotificationPriority;
}

const props = defineProps<Props>();
const emit = defineEmits<{
  'update:value': [value: NotificationApi.NotificationPriority];
}>();

/** 各优先级值的点位编码:紧急红点,重要琥珀点,普通无点 */
const DOTS: Record<string, string | undefined> = {
  IMPORTANT: 'bg-amber-500',
  NORMAL: undefined,
  URGENT: 'bg-red-500',
};

const options = computed(() =>
  getDictOptions(NOTIFICATION_DICT_TYPE.PRIORITY).map((option) => ({
    ...option,
    dot: DOTS[option.value],
  })),
);
</script>

<template>
  <div class="flex flex-wrap gap-1.5">
    <button
      v-for="option in options"
      :key="option.value"
      :class="
        props.value === option.value
          ? 'border-primary bg-primary/10 font-medium text-primary dark:bg-primary/20'
          : 'border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
      "
      class="inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors"
      type="button"
      @click="
        emit(
          'update:value',
          option.value as NotificationApi.NotificationPriority,
        )
      "
    >
      <span
        v-if="option.dot"
        :class="option.dot"
        class="inline-block size-1.5 rounded-full"
      ></span>
      {{ option.label }}
    </button>
  </div>
</template>
