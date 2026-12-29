<script lang="ts" setup>
import type { SystemNotificationApi } from '#/api/system/notification';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@panda/icons';

import { message } from '@panda-core/shadcn-ui';

import { uploadFileApi } from '#/api/system/file';

const props = withDefaults(
  defineProps<{
    modelValue?: SystemNotificationApi.NotificationAttachment[];
    placeholder?: string;
    uploadText?: string;
  }>(),
  {
    modelValue: () => [],
    placeholder: '',
    uploadText: '上传附件',
  },
);
const emit = defineEmits<{
  'update:modelValue': [SystemNotificationApi.NotificationAttachment[]];
}>();

const uploading = ref(false);
const list = computed(() => props.modelValue ?? []);

function formatSize(size?: number) {
  if (!size || size <= 0) return '';
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

async function handleFileChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (list.value.length >= 10) {
    message.warning('附件最多上传 10 个');
    return;
  }
  uploading.value = true;
  try {
    const result = await uploadFileApi(file, 'notification');
    emit('update:modelValue', [
      ...list.value,
      { name: file.name, size: file.size, url: result.url },
    ]);
  } finally {
    uploading.value = false;
  }
}

function handleRemove(index: number) {
  const next = [...list.value];
  next.splice(index, 1);
  emit('update:modelValue', next);
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-end gap-3">
      <label
        class="inline-flex w-fit cursor-pointer items-center gap-1.5 text-sm text-primary transition-opacity hover:opacity-75"
        :class="{ 'pointer-events-none opacity-60': uploading }"
      >
        <input
          class="hidden"
          :disabled="uploading"
          type="file"
          @change="handleFileChange"
        />
        <IconifyIcon
          class="size-4"
          :icon="uploading ? 'lucide:loader-circle' : 'lucide:paperclip'"
        />
        {{ uploading ? '上传中…' : uploadText }}
      </label>
    </div>
    <div
      v-for="(item, index) in list"
      :key="`${item.url}-${index}`"
      class="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/40 px-3 py-2"
    >
      <span class="flex min-w-0 flex-1 items-center gap-2">
        <IconifyIcon
          class="size-4 shrink-0 text-muted-foreground"
          icon="lucide:paperclip"
        />
        <span class="truncate text-sm">{{ item.name }}</span>
        <span v-if="item.size" class="shrink-0 text-xs text-muted-foreground">
          {{ formatSize(item.size) }}
        </span>
      </span>
      <button
        class="text-muted-foreground transition-colors hover:text-destructive"
        type="button"
        @click="handleRemove(index)"
      >
        <IconifyIcon class="size-4" icon="lucide:x" />
      </button>
    </div>
    <p
      v-if="placeholder && !list.length"
      class="text-right text-xs text-muted-foreground"
    >
      {{ placeholder }}
    </p>
  </div>
</template>
