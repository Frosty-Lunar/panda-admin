<script lang="ts" setup>
import { computed, defineAsyncComponent } from 'vue';

interface Props {
  allowImageUpload?: boolean;
  minHeight?: number;
  modelValue?: string;
  placeholder?: string;
  value?: string;
}

const props = withDefaults(defineProps<Props>(), {
  allowImageUpload: true,
  minHeight: 340,
  modelValue: undefined,
  placeholder: '',
  value: undefined,
});

const emit = defineEmits<{
  'update:modelValue': [string];
  'update:value': [string];
}>();

/** panda form 对自定义组件按 antd 风格用 value/onUpdate:value 绑定；同时兼容 modelValue 写法 */
const innerValue = computed<string>(() => {
  if (typeof props.value === 'string') {
    return props.value;
  }
  return props.modelValue ?? '';
});

function handleUpdate(value: string) {
  emit('update:value', value);
  emit('update:modelValue', value);
}

/**
 * 按需加载重量级编辑器内核（wangeditor 体积较大），
 * 该包装组件保持同步渲染，避免表单异步组件解析问题。
 */
const AsyncEditor = defineAsyncComponent(
  () => import('./notification-editor.vue'),
);
</script>

<template>
  <AsyncEditor
    :model-value="innerValue"
    :allow-image-upload="allowImageUpload"
    :min-height="minHeight"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  >
    <template #default>
      <div class="editor-loading" aria-hidden="true">
        <span class="editor-loading-bar"></span>
        <span class="editor-loading-block"></span>
      </div>
    </template>
  </AsyncEditor>
</template>

<style scoped>
.editor-loading {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  height: 340px;
  padding: 0.75rem;
  background: hsl(var(--card, var(--background)));
  border: 1px solid hsl(var(--border));
  border-radius: calc(var(--radius, 0.375rem) + 4px);
}

.editor-loading-bar {
  width: 55%;
  height: 1.75rem;
  background: hsl(var(--accent));
  border-radius: var(--radius, 0.375rem);
  animation: editor-pulse 1.2s ease-in-out infinite;
}

.editor-loading-block {
  flex: 1;
  background: hsl(var(--accent) / 55%);
  border-radius: var(--radius, 0.375rem);
  animation: editor-pulse 1.2s ease-in-out 0.2s infinite;
}

@keyframes editor-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .editor-loading-bar,
  .editor-loading-block {
    animation: none;
  }
}
</style>
