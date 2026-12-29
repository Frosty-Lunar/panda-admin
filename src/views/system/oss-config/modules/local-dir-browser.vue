<script lang="ts" setup>
import type { SystemStorageConfigApi } from '#/api/system/ossConfig';

import { ref } from 'vue';

import { usePandaModal } from '@panda/common-ui';
import { IconifyIcon } from '@panda/icons';

import { ArrowUp, Inbox } from '@panda-core/icons';
import {
  Button,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  PandaLoading,
} from '@panda-core/shadcn-ui';
import { message } from '@panda-core/shadcn-ui';

import { listLocalDirs } from '#/api/system/ossConfig';
import { $t } from '#/locales';

const emit = defineEmits<{ select: [path: string] }>();

const loading = ref(false);
const current = ref<null | SystemStorageConfigApi.LocalDirBrowse>(null);

async function load(path?: string) {
  loading.value = true;
  try {
    current.value = await listLocalDirs(path);
  } finally {
    loading.value = false;
  }
}

function enter(entry: SystemStorageConfigApi.LocalDirEntry) {
  if (loading.value) return;
  void load(entry.path);
}

function up() {
  if (loading.value || !current.value?.parent) return;
  void load(current.value.parent);
}

function choose() {
  const path = current.value?.path;
  if (!path) {
    message.warning($t('page.system.ossConfig.dirBrowserEmpty'));
    return;
  }
  emit('select', path);
  modalApi.close();
}

const [Modal, modalApi] = usePandaModal({
  onOpenChange(isOpen) {
    if (isOpen) void load(undefined);
  },
});

defineExpose({
  open: () => modalApi.open(),
});
</script>

<template>
  <Modal :title="$t('page.system.ossConfig.dirBrowserTitle')" class="w-[560px]">
    <div class="flex flex-col gap-3">
      <div
        class="rounded border border-border bg-muted/50 px-3 py-2 font-mono text-xs break-all text-foreground"
      >
        {{ current?.path ?? $t('page.system.ossConfig.dirBrowserEmpty') }}
      </div>

      <!-- 加载遮罩盖在列表上，保留当前目录内容避免闪烁 -->
      <div class="relative min-h-[120px]">
        <Empty v-if="!loading && (current?.directories?.length ?? 0) === 0">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox />
            </EmptyMedia>
            <EmptyDescription>
              {{ $t('page.system.ossConfig.dirBrowserEmpty') }}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
        <div v-else class="max-h-[320px] min-h-[120px] overflow-y-auto">
          <Button
            v-for="entry in current?.directories ?? []"
            :key="entry.path"
            class="w-full justify-start px-3 font-normal"
            type="button"
            variant="ghost"
            @click="enter(entry)"
          >
            <IconifyIcon class="size-4 shrink-0 text-muted-foreground" icon="lucide:folder" />
            <span class="truncate font-mono text-xs">{{ entry.name }}</span>
          </Button>
        </div>
        <PandaLoading :spinning="loading" />
      </div>
    </div>

    <template #footer>
      <div class="flex w-full justify-between">
        <Button
          :disabled="!current?.parent || loading"
          variant="outline"
          @click="up()"
        >
          <ArrowUp class="size-4" />
          {{ $t('page.system.ossConfig.dirBrowserUp') }}
        </Button>
        <Button :disabled="!current?.path" @click="choose()">
          {{ $t('page.system.ossConfig.dirBrowserChoose') }}
        </Button>
      </div>
    </template>
  </Modal>
</template>
