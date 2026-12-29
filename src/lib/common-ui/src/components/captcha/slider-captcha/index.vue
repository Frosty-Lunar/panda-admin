<script setup lang="ts">
import type {
  CaptchaVerifyPassingData,
  SliderCaptchaProps,
  SliderRotateVerifyPassingData,
} from '../types';

import {
  onBeforeUnmount,
  reactive,
  unref,
  useTemplateRef,
  watch,
  watchEffect,
} from 'vue';

import { $t } from '@panda/locales';

import { cn } from '@panda-core/shared/utils';

import { useTimeoutFn } from '@vueuse/core';

import SliderCaptchaAction from './slider-captcha-action.vue';
import SliderCaptchaBar from './slider-captcha-bar.vue';
import SliderCaptchaContent from './slider-captcha-content.vue';

const props = withDefaults(defineProps<SliderCaptchaProps>(), {
  actionStyle: () => ({}),
  barStyle: () => ({}),
  contentStyle: () => ({}),
  isSlot: false,
  successText: '',
  text: '',
  wrapperStyle: () => ({}),
});

const emit = defineEmits<{
  end: [PointerEvent];
  move: [SliderRotateVerifyPassingData];
  start: [PointerEvent];
  success: [CaptchaVerifyPassingData];
}>();

const modelValue = defineModel<boolean>({ default: false });

const state = reactive({
  endTime: 0,
  isMoving: false,
  isPassing: false,
  moveDistance: 0,
  startTime: 0,
  toLeft: false,
});

defineExpose({
  resume,
});

const wrapperRef = useTemplateRef<HTMLDivElement>('wrapperRef');
const barRef = useTemplateRef<InstanceType<typeof SliderCaptchaBar>>('barRef');
const contentRef =
  useTemplateRef<InstanceType<typeof SliderCaptchaContent>>('contentRef');
const actionRef =
  useTemplateRef<InstanceType<typeof SliderCaptchaAction>>('actionRef');

interface DragBounds {
  actionWidth: number;
  maxLeft: number;
  wrapperWidth: number;
}

let dragBounds: DragBounds = {
  actionWidth: 40,
  maxLeft: 174,
  wrapperWidth: 220,
};
let pendingMove:
  | undefined
  | {
      event: PointerEvent;
      moveX: number;
    };
let moveFrameId: number | undefined;

function requestFrame(callback: FrameRequestCallback) {
  if (typeof requestAnimationFrame === 'function') {
    return requestAnimationFrame(callback);
  }
  return window.setTimeout(callback, 16);
}

function cancelFrame(frameId: number) {
  if (typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(frameId);
    return;
  }
  window.clearTimeout(frameId);
}

watch(
  () => state.isPassing,
  (isPassing) => {
    if (isPassing) {
      const { endTime, startTime } = state;
      const time = (endTime - startTime) / 1000;
      emit('success', { isPassing, time: time.toFixed(1) });
      modelValue.value = isPassing;
    }
  },
);

watchEffect(() => {
  state.isPassing = !!modelValue.value;
});

function getEventPageX(e: PointerEvent): number {
  return e.pageX;
}

function getDragBounds(actionEl: HTMLDivElement): DragBounds {
  const wrapperWidth = wrapperRef.value?.offsetWidth ?? 220;
  const actionWidth = actionEl.offsetWidth || 40;
  return {
    actionWidth,
    maxLeft: Math.max(0, wrapperWidth - actionWidth - 6),
    wrapperWidth,
  };
}

function cancelPendingMove() {
  if (moveFrameId === undefined) {
    return;
  }
  cancelFrame(moveFrameId);
  moveFrameId = undefined;
  pendingMove = undefined;
}

function renderMove(event: PointerEvent, moveX: number) {
  const actionEl = unref(actionRef);
  const barEl = unref(barRef);
  if (!actionEl || !barEl) return;

  const { actionWidth, maxLeft, wrapperWidth } = dragBounds;
  emit('move', {
    event,
    moveDistance: state.moveDistance,
    moveX,
  });

  if (moveX > 0 && moveX <= maxLeft) {
    actionEl.setLeft(`${moveX}px`);
    barEl.setWidth(`${moveX + actionWidth / 2}px`);
    return;
  }
  if (moveX > maxLeft) {
    actionEl.setLeft(`${wrapperWidth - actionWidth}px`);
    barEl.setWidth(`${wrapperWidth - actionWidth / 2}px`);
    if (!props.isSlot) {
      checkPass();
    }
  }
}

function handleDragStart(e: PointerEvent) {
  if (state.isPassing) {
    return;
  }
  const actionEl = actionRef.value;
  const actionStyle = actionEl?.getStyle();
  if (!actionEl || !actionStyle) return;
  if (e.button !== 0) return;
  e.preventDefault();
  actionEl.getEl()?.setPointerCapture(e.pointerId);
  emit('start', e);

  const actionNode = actionEl.getEl();
  if (!actionNode) return;
  dragBounds = getDragBounds(actionNode);
  state.moveDistance =
    getEventPageX(e) -
    Number.parseInt(actionStyle.left.replace('px', '') || '0', 10);
  state.startTime = Date.now();
  state.isMoving = true;
}

function handleDragMoving(e: PointerEvent) {
  if (!state.isMoving) {
    return;
  }

  pendingMove = {
    event: e,
    moveX: getEventPageX(e) - state.moveDistance,
  };
  if (moveFrameId !== undefined) {
    return;
  }
  moveFrameId = requestFrame(() => {
    moveFrameId = undefined;
    const nextMove = pendingMove;
    pendingMove = undefined;
    if (nextMove && state.isMoving) {
      renderMove(nextMove.event, nextMove.moveX);
    }
  });
}

function handleDragEnd(e: PointerEvent) {
  const { isMoving, isPassing, moveDistance } = state;
  if (isMoving && !isPassing) {
    cancelPendingMove();
    if (e.type === 'pointercancel') {
      state.isMoving = false;
      resume();
      return;
    }

    emit('end', e);
    const actionEl = actionRef.value;
    const barEl = unref(barRef);
    if (!actionEl || !barEl) return;
    const moveX = getEventPageX(e) - moveDistance;
    const { actionWidth, maxLeft, wrapperWidth } = dragBounds;
    if (moveX < maxLeft) {
      if (props.isSlot) {
        setTimeout(() => {
          if (modelValue.value) {
            const contentEl = unref(contentRef);
            const contentNode = contentEl?.getEl();
            const barNode = barEl.getEl();
            if (contentNode && barNode) {
              contentNode.style.width = `${Number.parseInt(barNode.style.width || '0', 10)}px`;
            }
          } else {
            resume();
          }
        }, 0);
      } else {
        resume();
      }
    } else {
      actionEl.setLeft(`${wrapperWidth - actionWidth}px`);
      barEl.setWidth(`${wrapperWidth - actionWidth / 2}px`);
      checkPass();
    }
    state.isMoving = false;
  }
}

function checkPass() {
  if (props.isSlot) {
    resume();
    return;
  }
  state.endTime = Date.now();
  state.isPassing = true;
  state.isMoving = false;
}

function resume() {
  cancelPendingMove();
  state.isMoving = false;
  state.isPassing = false;
  state.moveDistance = 0;
  state.toLeft = false;
  state.startTime = 0;
  state.endTime = 0;
  const actionEl = unref(actionRef);
  const barEl = unref(barRef);
  const contentEl = unref(contentRef);
  if (!actionEl || !barEl || !contentEl) return;

  const contentNode = contentEl.getEl();
  if (!contentNode) return;

  contentNode.style.width = '100%';
  state.toLeft = true;
  useTimeoutFn(() => {
    state.toLeft = false;
    actionEl.setLeft('0');
    barEl.setWidth('0');
  }, 300);
}

onBeforeUnmount(cancelPendingMove);
</script>

<template>
  <div
    ref="wrapperRef"
    :class="
      cn(
        'relative flex h-10 w-full items-center overflow-hidden rounded-lg border border-input bg-background text-center transition-[border-color,box-shadow]',
        state.isPassing && 'border-primary shadow-xs',
        props.class,
      )
    "
    :style="wrapperStyle"
    class="touch-none select-none!"
    @pointercancel="handleDragEnd"
    @pointermove="handleDragMoving"
    @pointerup="handleDragEnd"
  >
    <SliderCaptchaBar
      ref="barRef"
      :bar-style="barStyle"
      :to-left="state.toLeft"
    />
    <SliderCaptchaContent
      ref="contentRef"
      :content-style="contentStyle"
      :is-passing="state.isPassing"
      :success-text="successText || $t('ui.captcha.sliderSuccessText')"
      :text="text || $t('ui.captcha.sliderDefaultText')"
    >
      <template v-if="$slots.text" #text>
        <slot :is-passing="state.isPassing" name="text" />
      </template>
    </SliderCaptchaContent>

    <SliderCaptchaAction
      ref="actionRef"
      :action-style="actionStyle"
      :is-passing="state.isPassing"
      :to-left="state.toLeft"
      @pointerdown="handleDragStart"
    >
      <template v-if="$slots.actionIcon" #icon>
        <slot :is-passing="state.isPassing" name="actionIcon" />
      </template>
    </SliderCaptchaAction>
  </div>
</template>
