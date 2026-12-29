<script setup lang="ts">
import { computed } from 'vue';

import { useScrollLock } from '@panda-core/composables';
import { cn } from '@panda-core/shared/utils';

/**
 * 弹窗遮罩。
 *
 * shadcn-vue 上游的 Dialog/Sheet/AlertDialog 在 `modal=false` 时不会渲染遮罩，
 * 而本项目为了允许下拉框、选择器等浮层可点击，统一以 `modal=false` 渲染。
 * 因此遮罩、模糊、层级和 body 滚动锁由 popup-ui 自己负责。
 */
const props = withDefaults(
  defineProps<{
    class?: any;
    dismissableAttr?: 'drawer' | 'modal';
    dismissableModalId?: string;
    overlayBlur?: number;
    position?: 'absolute' | 'fixed';
    zIndex?: number;
  }>(),
  {
    class: undefined,
    dismissableAttr: 'modal',
    dismissableModalId: undefined,
    overlayBlur: undefined,
    position: 'fixed',
    zIndex: undefined,
  },
);

// 组件卸载时自动解锁滚动
useScrollLock();

/** 用动态属性名兼容 modal / drawer 两套既有的外部点击判定逻辑。 */
const dismissableAttrs = computed(() => {
  if (!props.dismissableModalId) return {};
  return {
    [`data-dismissable-${props.dismissableAttr}`]: props.dismissableModalId,
  };
});
</script>

<template>
  <div
    v-bind="dismissableAttrs"
    :style="{
      ...(props.zIndex ? { zIndex: props.zIndex } : {}),
      position: props.position,
      backdropFilter:
        props.overlayBlur && props.overlayBlur > 0
          ? `blur(${props.overlayBlur}px)`
          : 'none',
    }"
    :class="cn('bg-overlay inset-0 z-popup fixed', props.class)"
  ></div>
</template>
