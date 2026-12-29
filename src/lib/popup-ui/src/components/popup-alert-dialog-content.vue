<script setup lang="ts">
import type {
  AlertDialogContentEmits,
  AlertDialogContentProps,
} from 'reka-ui';

import type { HTMLAttributes } from 'vue';

import { computed, ref } from 'vue';

import { cn } from '@panda-core/shared/utils';

import {
  AlertDialogContent,
  AlertDialogPortal,
  useForwardPropsEmits,
} from 'reka-ui';

import PopupOverlay from './popup-overlay.vue';
import { usePopupEvents } from './use-popup-events';

/**
 * Alert 专用的确认框外壳：语义同 popup-dialog-content。
 * 额外保留 centered 定位（顶部 10vh / 垂直居中两种）。
 */
interface PopupAlertDialogContentProps extends AlertDialogContentProps {
  centered?: boolean;
  class?: HTMLAttributes['class'];
  modal?: boolean;
  open?: boolean;
  overlayBlur?: number;
  zIndex?: number;
}

defineOptions({
  inheritAttrs: false,
});

const props = withDefaults(defineProps<PopupAlertDialogContentProps>(), {
  centered: true,
  class: undefined,
  modal: true,
  overlayBlur: undefined,
  zIndex: undefined,
});

const emits = defineEmits<
  AlertDialogContentEmits & { close: []; closed: []; opened: [] }
>();

const delegatedProps = computed(() => {
  const {
    centered: _centered,
    class: _class,
    modal: _modal,
    open: _open,
    overlayBlur: _overlayBlur,
    zIndex: _zIndex,
    ...delegated
  } = props;

  return delegated;
});

const forwarded = useForwardPropsEmits(delegatedProps, emits);

const contentRef = ref<InstanceType<typeof AlertDialogContent> | null>(null);

const { handleAnimationEvent } = usePopupEvents({
  contentRef,
  isOpen: () => !!props.open,
  onClosed: () => emits('closed'),
  onOpened: () => emits('opened'),
});

defineExpose({
  getContentRef: () => contentRef.value,
});
</script>

<template>
  <AlertDialogPortal>
    <Transition name="fade" appear>
      <PopupOverlay
        v-if="open && modal"
        :overlay-blur="overlayBlur"
        :z-index="zIndex"
        @click="() => emits('close')"
      />
    </Transition>
    <AlertDialogContent
      ref="contentRef"
      data-slot="alert-dialog-content"
      :style="{ ...(zIndex ? { zIndex } : {}), position: 'fixed' }"
      @animationcancel="handleAnimationEvent"
      @animationend="handleAnimationEvent"
      v-bind="{ ...$attrs, ...forwarded }"
      :class="
        cn(
          'bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 z-popup fixed left-[50%] w-full max-w-[calc(100%-2rem)] translate-x-[-50%] rounded-lg border p-6 shadow-lg duration-200 sm:max-w-lg',
          {
            'data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-top-[48%] top-[10vh]':
              !centered,
            'data-[state=closed]:slide-out-to-top-[148%] data-[state=open]:slide-in-from-top-[98%] top-1/2 -translate-y-1/2':
              centered,
          },
          props.class,
        )
      "
    >
      <slot />
    </AlertDialogContent>
  </AlertDialogPortal>
</template>
