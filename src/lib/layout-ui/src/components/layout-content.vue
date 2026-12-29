<script setup lang="ts">
import type { CSSProperties } from 'vue';

import type { ContentCompactType } from '@panda-core/typings';

import { computed, ref } from 'vue';

import { useElementSize } from '@vueuse/core';

interface Props {
  /**
   * 内容区域定宽
   */
  contentCompact: ContentCompactType;
  /**
   * 定宽布局宽度
   */
  contentCompactWidth: number;
  padding: number;
  paddingBottom: number;
  paddingLeft: number;
  paddingRight: number;
  paddingTop: number;
}

const props = withDefaults(defineProps<Props>(), {});

/**
 * 遮罩视口要正好覆盖内容滚动区。
 *
 * 原来用 `100dvh - 头部 - 底部` 计算，但内容区有自己的内边距和
 * 滚动条，两者会差出几像素（实测 8px），导致内容区凭空多出一条滚动条。
 * 改成直接量内容区自身高度，跟随它变化。
 */
const rootRef = ref<HTMLElement | null>(null);
const { height: rootHeight } = useElementSize(rootRef);

const overlayViewportStyle = computed<CSSProperties>(() => ({
  height: `${rootHeight.value}px`,
}));

const style = computed((): CSSProperties => {
  const {
    contentCompact,
    padding,
    paddingBottom,
    paddingLeft,
    paddingRight,
    paddingTop,
  } = props;

  const compactStyle: CSSProperties =
    contentCompact === 'compact'
      ? { margin: '0 auto', width: `${props.contentCompactWidth}px` }
      : {};
  return {
    ...compactStyle,
    flex: 1,
    minWidth: 0,
    padding: `${padding}px`,
    paddingBottom: `${paddingBottom}px`,
    paddingLeft: `${paddingLeft}px`,
    paddingRight: `${paddingRight}px`,
    paddingTop: `${paddingTop}px`,
  };
});
</script>

<template>
  <main ref="rootRef" :style="style" class="relative min-w-0">
    <div
      v-if="$slots.overlay"
      data-layout-region="content-overlay"
      class="pointer-events-none sticky top-0 z-150 h-0 w-full"
    >
      <div
        :style="overlayViewportStyle"
        data-layout-region="overlay-viewport"
        class="pointer-events-none relative min-h-0 w-full"
      >
        <slot name="overlay" />
      </div>
    </div>
    <slot />
  </main>
</template>
