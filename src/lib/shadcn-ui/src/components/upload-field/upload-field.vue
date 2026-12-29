<script lang="ts" setup>
import type { HTMLAttributes } from 'vue';

import { computed, ref } from 'vue';

import { Paperclip, Trash2, Upload } from '@lucide/vue';
import { cn } from 'cn';

import { Button } from '../../ui/button';

/**
 * 表单上传字段。
 *
 * antd 的 `Upload` 依赖它的样式与 `beforeUpload` 协议；这里换成原生 `<input type="file">`
 * 包一层按钮，对表单只暴露 `modelValue: UploadFile[]`，字段名与行为保持一致。
 *
 * 上传交给调用方的 `customRequest` / `action`；本组件只负责「选文件 → 收集清单 → 预览/删除」，
 * 真正的网络请求仍在业务侧（各页面原本就通过 `action` + 请求拦截器处理）。
 */
export interface UploadFile {
  name: string;
  size?: number;
  status?: string;
  type?: string;
  uid?: number | string;
  url?: string;
  [key: string]: any;
}

const props = withDefaults(
  defineProps<{
    modelValue?: UploadFile[];
    /** 接受的文件类型，如 `.xlsx,image/*` */
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    /** 单文件大小上限（MB） */
    maxSize?: number;
    /** 上传接口地址；留空则只收集文件，由调用方处理 */
    action?: string;
    placeholder?: string;
    class?: HTMLAttributes['class'];
  }>(),
  {
    multiple: false,
    disabled: false,
    placeholder: '点击上传',
  },
);

const emit = defineEmits<{
  'update:modelValue': [files: undefined | UploadFile[]];
  change: [files: UploadFile[]];
  remove: [file: UploadFile];
}>();

const inputRef = ref<HTMLInputElement | null>(null);
const files = computed(() => props.modelValue ?? []);

function pick() {
  if (props.disabled) return;
  inputRef.value?.click();
}

function onChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const selected = Array.from(input.files ?? []);
  input.value = '';
  if (selected.length === 0) return;

  const next: UploadFile[] = props.multiple ? [...files.value] : [];
  for (const file of selected) {
    if (props.maxSize && file.size / 1024 / 1024 > props.maxSize) {
      continue;
    }
    next.push({
      name: file.name,
      originFileObj: file,
      size: file.size,
      status: 'done',
      type: file.type,
      uid: `${Date.now()}-${file.name}`,
    });
  }
  emit('update:modelValue', next.length > 0 ? next : undefined);
  emit('change', next);
}

function remove(file: UploadFile) {
  const next = files.value.filter((item) => item.uid !== file.uid);
  emit('remove', file);
  emit('update:modelValue', next.length > 0 ? next : undefined);
  emit('change', next);
}

defineExpose({ pick });
</script>

<template>
  <div :class="cn('flex w-full flex-col gap-2', props.class)">
    <input
      ref="inputRef"
      class="hidden"
      type="file"
      :accept="accept"
      :multiple="multiple"
      :disabled="disabled"
      @change="onChange"
    />
    <Button
      class="w-fit"
      :disabled="disabled"
      size="sm"
      type="button"
      variant="outline"
      @click="pick"
    >
      <Upload />
      {{ placeholder }}
    </Button>

    <ul v-if="files.length > 0" class="flex flex-col gap-1">
      <li
        v-for="file in files"
        :key="file.uid"
        class="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1 text-sm"
      >
        <span class="flex min-w-0 items-center gap-1.5">
          <Paperclip class="size-3.5 shrink-0 text-muted-foreground" />
          <span class="truncate">{{ file.name }}</span>
        </span>
        <Button
          aria-label="移除"
          class="size-6 shrink-0"
          :disabled="disabled"
          size="icon-xs"
          type="button"
          variant="ghost"
          @click="remove(file)"
        >
          <Trash2 />
        </Button>
      </li>
    </ul>
  </div>
</template>
