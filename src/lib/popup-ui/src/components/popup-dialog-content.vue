<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from 'reka-ui';

import type { HTMLAttributes } from 'vue';

import { computed, ref } from 'vue';

import { cn } from '@panda-core/shared/utils';

import { X } from '@lucide/vue';
import {
  DialogClose,
  DialogContent,
  DialogPortal,
  useForwardPropsEmits,
} from 'reka-ui';

import PopupOverlay from './popup-overlay.vue';
import { usePopupEvents } from './use-popup-events';

/**
 * Modal 专用的对话框外壳。
 *
 * shadcn-vue 上游的 DialogContent 固定挂载到 body 且不自带遮罩/层级控制。
 * Modal 需要：可挂载到主内容区、自绘遮罩、模糊、层级、失活保持、
 * 动画结束事件。这些都属于 popup-ui 的职责，因此在这里基于 reka-ui
 * 原语组合，上游 ui/dialog 保持纯净。
 */
interface PopupDialogContentProps extends DialogContentProps {
  animationType?: 'scale' | 'slide';
  appendTo?: HTMLElement | string;
  class?: HTMLAttributes['class'];
  closeClass?: any;
  closeDisabled?: boolean;
  dismissableModalId?: string;
  inactive?: boolean;
  modal?: boolean;
  open?: boolean;
  overlayBlur?: number;
  showCloseButton?: boolean;
  zIndex?: number;
}

defineOptions({
  inheritAttrs: false,
});

const props = withDefaults(defineProps<PopupDialogContentProps>(), {
  animationType: 'slide',
  appendTo: 'body',
  class: undefined,
  closeClass: undefined,
  closeDisabled: false,
  dismissableModalId: undefined,
  inactive: false,
  overlayBlur: undefined,
  showCloseButton: true,
  zIndex: undefined,
});

const emits = defineEmits<
  DialogContentEmits & { close: []; closed: []; opened: [] }
>();

const delegatedProps = computed(() => {
  const {
    animationType: _animationType,
    appendTo: _appendTo,
    class: _class,
    closeClass: _closeClass,
    closeDisabled: _closeDisabled,
    dismissableModalId: _dismissableModalId,
    inactive: _inactive,
    modal: _modal,
    open: _open,
    overlayBlur: _overlayBlur,
    showCloseButton: _showCloseButton,
    zIndex: _zIndex,
    ...delegated
  } = props;

  return delegated;
});

const forwarded = useForwardPropsEmits(delegatedProps, emits);

function isAppendToBody() {
  return (
    !props.appendTo ||
    props.appendTo === 'body' ||
    props.appendTo === document.body
  );
}

const position = computed(() =>
  isAppendToBody() ? ('fixed' as const) : ('absolute' as const),
);

const contentRef = ref<InstanceType<typeof DialogContent> | null>(null);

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
  <DialogPortal :to="appendTo">
    <Transition v-if="!inactive" name="fade">
      <PopupOverlay
        v-if="open && modal"
        :dismissable-modal-id="dismissableModalId"
        :overlay-blur="overlayBlur"
        :position="position"
        :z-index="zIndex"
        @click="() => emits('close')"
      />
    </Transition>
    <DialogContent
      ref="contentRef"
      :style="{ ...(zIndex ? { zIndex } : {}), position }"
      data-slot="dialog-content"
      @animationcancel="handleAnimationEvent"
      @animationend="handleAnimationEvent"
      v-bind="{ ...$attrs, ...forwarded }"
      :class="
        cn(
          'bg-background data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 z-popup w-full p-6 shadow-lg outline-hidden duration-300 sm:rounded-xl',
          {
            'data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-top-[48%]':
              animationType === 'slide' && !inactive,
          },
          props.class,
        )
      "
    >
      <slot />

      <DialogClose
        v-if="showCloseButton"
        :disabled="closeDisabled"
        data-slot="dialog-close"
        :class="
          cn(
            'text-foreground/80 hover:bg-accent hover:text-accent-foreground focus:outline-hidden disabled:pointer-events-none absolute top-3 right-3 h-6 w-6 rounded-full px-1 text-lg opacity-70 transition-opacity hover:opacity-100',
            props.closeClass,
          )
        "
        @click="() => emits('close')"
      >
        <X class="size-4" />
      </DialogClose>
    </DialogContent>
  </DialogPortal>
</template>
