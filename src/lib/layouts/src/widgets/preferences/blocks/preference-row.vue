<script setup lang="ts">
/**
 * 偏好设置的一行：「名称 + 说明」在左，控件在右。
 * 窄屏时控件换到下一行，避免撑破抽屉。
 */
interface Props {
  /** 行名称 */
  label?: string;
  /** 一句话说明，显示在名称下方 */
  description?: string;
  /** 子项缩进（参考站 preference-child-row） */
  child?: boolean;
}

defineOptions({
  name: 'PreferenceRow',
});

withDefaults(defineProps<Props>(), {
  child: false,
  description: '',
  label: '',
});
</script>

<template>
  <div
    class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md px-2 py-2.5" :class="[
      child && 'pl-6',
    ]"
  >
    <div class="min-w-0 flex-1">
      <div class="text-sm leading-5 text-foreground">
        <slot name="label">
          {{ label }}
        </slot>
      </div>
      <p
        v-if="description || $slots.description"
        class="mt-0.5 text-xs leading-5 text-muted-foreground"
      >
        <slot name="description">
          {{ description }}
        </slot>
      </p>
    </div>
    <div class="shrink-0">
      <slot name="control" />
    </div>
  </div>
</template>
