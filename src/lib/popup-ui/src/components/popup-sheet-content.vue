<script setup lang="ts">
import type { DialogContentEmits, DialogContentProps } from 'reka-ui';

import type { HTMLAttributes } from 'vue';

import { computed, ref } from 'vue';

import { cn } from '@panda-core/shared/utils';

import {
  DialogContent,
  DialogPortal,
  useForwardPropsEmits,
} from 'reka-ui';

import PopupOverlay from './popup-overlay.vue';
import { usePopupEvents } from './use-popup-events';

/**
 * Drawer 专用的抽屉外壳，语义同 popup-dialog-content：
 * 上游 ui/sheet 保持纯净，挂载点/遮罩/层级/动画事件由 popup-ui 负责。
 */
interface PopupSheetContentProps extends DialogContentProps {
  appendTo?: HTMLElement | string;
  class?: HTMLAttributes['class'];
  dismissableAttr?: 'drawer' | 'modal';
  dismissableModalId?: string;
  inactive?: boolean;
  modal?: boolean;
  open?: boolean;
  overlayBlur?: number;
  side?: 'bottom' | 'left' | 'right' | 'top';
  zIndex?: number;
}

const props = withDefaults(defineProps<PopupSheetContentProps>(), {
  appendTo: 'body',
  class: undefined,
  dismissableAttr: 'modal',
  dismissableModalId: undefined,
  inactive: false,
  overlayBlur: undefined,
  side: 'right',
  zIndex: undefined,
});

const emits = defineEmits<
  DialogContentEmits & { close: []; closed: []; opened: [] }
>();

const delegatedProps = computed(() => {
  const {
    appendTo: _appendTo,
    class: _class,
    dismissableAttr: _dismissableAttr,
    dismissableModalId: _dismissableModalId,
    inactive: _inactive,
    modal: _modal,
    open: _open,
    overlayBlur: _overlayBlur,
    side: _side,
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

const sideClass = computed(() => {
  switch (props.side) {
    case 'bottom': {
      return 'data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom inset-x-0 bottom-0 border-t';
    }
    case 'left': {
      return 'data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left inset-y-0 left-0 h-full w-3/4 border-r sm:max-w-sm';
    }
    case 'top': {
      return 'data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top inset-x-0 top-0 border-b';
    }
    default: {
      return 'data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right inset-y-0 right-0 h-full w-3/4 border-l sm:max-w-sm';
    }
  }
});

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
        :dismissable-attr="dismissableAttr"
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
      data-slot="sheet-content"
      @animationcancel="handleAnimationEvent"
      @animationend="handleAnimationEvent"
      v-bind="{ ...$attrs, ...forwarded }"
      :class="
        cn(
          'bg-background data-[state=open]:animate-in data-[state=closed]:animate-out z-popup flex flex-col gap-4 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500',
          sideClass,
          props.class,
        )
      "
    >
      <slot />
    </DialogContent>
  </DialogPortal>
</template>
