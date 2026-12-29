<script setup lang="ts">
import type { CSSProperties } from 'vue';

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

interface Props {
  /**
   * 高度
   */
  height: number;
  /**
   * 页签样式：segment 时整条页签放在浅灰凹槽里（参考站风格）
   */
  styleType?: string;
}

const props = withDefaults(defineProps<Props>(), {
  styleType: 'segment',
});

const style = computed((): CSSProperties => {
  const { height } = props;
  return {
    height: `${height}px`,
  };
});

/**
 * 是否分段风格：
 * 偏好可能来自云端/本地旧值，未必等于实际渲染出的样式，
 * 因此同时看渲染结果（.tabs-segment 容器）再决定要不要套凹槽。
 */
const renderedSegment = ref(props.styleType === 'segment');
let observer: MutationObserver | undefined;

const isSegment = computed(
  () => props.styleType === 'segment' || renderedSegment.value,
);

onMounted(() => {
  const root = document.querySelector('.tabs-view-scrollbar');
  if (!root) return;
  const sync = () => {
    renderedSegment.value = !!root.querySelector('.tabs-segment');
  };
  sync();
  observer = new MutationObserver(sync);
  observer.observe(root, { childList: true, subtree: true });
});

watch(
  () => props.styleType,
  (value) => {
    renderedSegment.value = value === 'segment';
  },
);

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <section
    :style="style"
    class="flex w-full border-b border-border bg-background transition-colors duration-200"
  >
    <!-- 分段风格：整条内容收进一个浅灰凹槽，左右不留缝 -->
    <div
      v-if="isSegment"
      class="mx-2 flex h-full min-w-0 flex-1 items-center gap-2"
    >
      <div
        class="flex h-9 min-w-0 flex-1 items-center overflow-hidden rounded-md bg-muted p-1"
      >
        <slot />
      </div>
    </div>
    <slot v-else />
  </section>
</template>
