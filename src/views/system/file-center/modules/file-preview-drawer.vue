<script lang="ts" setup>
import type { PreviewLocale, PreviewPlugin } from '@open-file-viewer/core';

import type { SystemFileCenterApi } from '#/api/system/file-center';

import { computed, onUnmounted, ref, watch } from 'vue';

import { IconifyIcon } from '@panda/icons';
import { preferences } from '@panda/preferences';

import { Download } from '@panda-core/icons';
import {
  Button,
  message,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  Spinner,
} from '@panda-core/shadcn-ui';

import {
  audioPlugin,
  imagePlugin,
  officePlugin,
  pdfPlugin,
  textPlugin,
  videoPlugin,
} from '@open-file-viewer/core';
import { OpenFileViewer } from '@open-file-viewer/vue';
import VueOfficeDocx from '@vue-office/docx';
import VueOfficeExcel from '@vue-office/excel';
import VueOfficePptx from '@vue-office/pptx';

import {
  downloadFileCenterObject,
  previewFileCenterObject,
} from '#/api/system/file-center';
import { $t } from '#/locales';

import { formatBytes } from '../format';
import {
  classifyObjectPreview,
  normalizeObjectExtension,
  resolveBlobPreviewCategory,
} from '../preview/preview-classifier';

import '@open-file-viewer/core/style.css';
import '@vue-office/docx/lib/index.css';
import '@vue-office/excel/lib/index.css';

const props = defineProps<{
  canDownload: boolean;
  object: null | SystemFileCenterApi.ObjectItem;
  open: boolean;
  storageId?: SystemFileCenterApi.Id;
}>();

const emit = defineEmits<{ close: [] }>();

const pdfWorkerSrc = new URL('pdfjs-dist/build/pdf.worker.mjs', import.meta.url)
  .href;

/** officePlugin 的 convert 钩子只对 complex-docx/legacy-office 生效，xlsx 等由抽屉层自行分流 */
const previewPlugins: PreviewPlugin[] = [
  imagePlugin(),
  videoPlugin(),
  audioPlugin(),
  officePlugin(),
  pdfPlugin({ workerSrc: pdfWorkerSrc }),
  textPlugin(),
];

/**
 * Office 文档在前端按类型分流渲染：xlsx→ExcelJS 真网格、docx→docx-preview、pptx→幻灯片渲染器；
 * xls 等老格式交给 OpenFileViewer 内置渲染兜底，全程无后端转换依赖。
 */
const loading = ref(false);
const downloading = ref(false);
const renderError = ref<null | string>(null);
const previewBlob = ref<Blob>();
const officeBuffer = ref<ArrayBuffer>();
const officeKind = ref<'docx' | 'excel' | 'pptx'>();
const resolvedCategory = ref<SystemFileCenterApi.PreviewCategory>();
let controller: AbortController | undefined;
let generation = 0;

const category = computed<SystemFileCenterApi.PreviewCategory>(() =>
  props.object ? classifyObjectPreview(props.object) : 'UNSUPPORTED',
);
const displayCategory = computed(
  () => resolvedCategory.value ?? category.value,
);
const supported = computed(
  () => props.object?.previewable === true && category.value !== 'UNSUPPORTED',
);
const previewLocale = computed<PreviewLocale>(() =>
  preferences.app.locale === 'zh-CN' ? 'zh-CN' : 'en-US',
);
const previewToolbar = computed(() => ({ download: props.canDownload }));

/** 不可预览时的占位图标：加载失败给告警，其余按文件类别 */
const placeholderIcon = computed(() =>
  renderError.value
    ? 'lucide:alert-triangle'
    : categoryIcon(displayCategory.value),
);

function categoryIcon(categoryValue: SystemFileCenterApi.PreviewCategory) {
  return {
    AUDIO: 'lucide:audio-lines',
    IMAGE: 'lucide:image',
    PDF: 'lucide:file-text',
    SHEET: 'lucide:sheet',
    SLIDE: 'lucide:presentation',
    TEXT: 'lucide:file-code-2',
    UNSUPPORTED: 'lucide:file-question',
    VIDEO: 'lucide:video',
    WORD: 'lucide:file-type-2',
  }[categoryValue];
}

function categoryLabel(categoryValue: SystemFileCenterApi.PreviewCategory) {
  return $t(`page.system.fileCenter.fileCategories.${categoryValue}`);
}

function resetPreview() {
  controller?.abort();
  controller = undefined;
  generation++;
  previewBlob.value = undefined;
  officeBuffer.value = undefined;
  officeKind.value = undefined;
  resolvedCategory.value = undefined;
  renderError.value = null;
  loading.value = false;
}

async function loadPreview() {
  resetPreview();
  const object = props.object;
  const storageId = props.storageId;
  if (!props.open || !object || storageId === undefined || !supported.value) {
    return;
  }

  const requestGeneration = generation;
  const requestController = new AbortController();
  controller = requestController;
  loading.value = true;
  try {
    const response = await previewFileCenterObject(
      { objectKey: object.key, storageConfigId: storageId },
      { signal: requestController.signal },
    );
    if (requestController.signal.aborted || requestGeneration !== generation) {
      return;
    }
    previewBlob.value = response;
    resolvedCategory.value = resolveBlobPreviewCategory(
      category.value,
      response,
    );
    const extension = normalizeObjectExtension(object);
    let directOfficeKind: 'docx' | 'excel' | 'pptx' | undefined;
    if (extension === 'xlsx' || extension === 'xlsm') {
      directOfficeKind = 'excel';
    } else if (extension === 'docx') {
      directOfficeKind = 'docx';
    } else if (extension === 'pptx') {
      directOfficeKind = 'pptx';
    }
    if (directOfficeKind) {
      const buffer = await response.arrayBuffer();
      if (
        !requestController.signal.aborted &&
        requestGeneration === generation
      ) {
        officeBuffer.value = buffer;
        officeKind.value = directOfficeKind;
      }
    }
  } catch (error) {
    if (!requestController.signal.aborted && requestGeneration === generation) {
      renderError.value =
        error instanceof Error
          ? error.message
          : $t('page.system.fileCenter.previewFailed');
    }
  } finally {
    if (requestGeneration === generation) loading.value = false;
    if (controller === requestController) controller = undefined;
  }
}

async function download() {
  if (!props.object || props.storageId === undefined || !props.canDownload) {
    return;
  }
  downloading.value = true;
  try {
    const response = await downloadFileCenterObject({
      objectKey: props.object.key,
      storageConfigId: props.storageId,
    });
    const url = URL.createObjectURL(response);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = props.object.name;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  } catch (error) {
    message.error(
      error instanceof Error
        ? error.message
        : $t('page.system.fileCenter.downloadFailed'),
    );
  } finally {
    downloading.value = false;
  }
}

function handleRenderError(error?: unknown) {
  renderError.value =
    error instanceof Error
      ? error.message
      : $t('page.system.fileCenter.renderFailed');
}

function handleSheetOpen(value: boolean) {
  if (!value) emit('close');
}

watch(
  () => [props.open, props.object?.key, props.storageId] as const,
  () => void loadPreview(),
  { immediate: true },
);

onUnmounted(resetPreview);
</script>

<template>
  <Sheet :open="open" @update:open="handleSheetOpen">
    <SheetContent
      class="flex w-full flex-col gap-0 p-0 sm:max-w-none lg:w-[min(1040px,100vw)]"
      side="right"
    >
      <SheetHeader
        class="flex flex-row items-center justify-between gap-3 border-b px-4 py-3 pr-12"
      >
        <div class="min-w-0">
          <SheetTitle class="truncate text-base">
            {{ object?.name || $t('page.system.fileCenter.previewTitle') }}
          </SheetTitle>
          <SheetDescription class="sr-only">
            {{ $t('page.system.fileCenter.previewTitle') }}
          </SheetDescription>
        </div>
        <Button
          v-if="canDownload && object"
          size="sm"
          :disabled="downloading"
          @click="download"
        >
          <Spinner v-if="downloading" />
          <Download v-else />
          {{ $t('page.system.fileCenter.download') }}
        </Button>
      </SheetHeader>

      <div v-if="object" class="preview-shell">
        <!-- 元信息条：类别 · 大小 · 修改时间 · 对象 Key，一行读完这个文件 -->
        <div class="preview-meta">
          <span class="preview-meta-icon" aria-hidden="true">
            <IconifyIcon :icon="categoryIcon(displayCategory)" />
          </span>
          <span class="preview-meta-name">
            {{ categoryLabel(displayCategory) }}
          </span>
          <span class="preview-meta-sep" aria-hidden="true">·</span>
          <span class="preview-meta-item">{{ formatBytes(object.size) }}</span>
          <template v-if="object.lastModified">
            <span class="preview-meta-sep" aria-hidden="true">·</span>
            <span class="preview-meta-item">{{ object.lastModified }}</span>
          </template>
          <code class="preview-meta-key" :title="object.key">
            {{ object.key }}
          </code>
        </div>

        <!-- 预览舞台：撑满抽屉剩余高度，文件内容占满整个台面 -->
        <div class="preview-stage">
          <div v-if="loading" class="preview-loading">
            <Spinner class="size-6 text-primary" />
          </div>
          <!-- xlsx/docx/pptx：前端 Office 渲染器按类型分流，按源文件版式直出 -->
          <div v-if="officeKind === 'excel'" class="office-renderer">
            <VueOfficeExcel :src="officeBuffer" @error="handleRenderError" />
          </div>
          <div v-else-if="officeKind === 'docx'" class="office-renderer">
            <VueOfficeDocx :src="officeBuffer" @error="handleRenderError" />
          </div>
          <div v-else-if="officeKind === 'pptx'" class="office-renderer">
            <VueOfficePptx :src="officeBuffer" @error="handleRenderError" />
          </div>
          <OpenFileViewer
            v-else-if="previewBlob && supported && !renderError"
            :file="previewBlob"
            :file-name="object.name"
            :mime-type="previewBlob.type"
            :plugins="previewPlugins"
            :locale="previewLocale"
            :toolbar="previewToolbar"
            theme="auto"
            width="100%"
            height="100%"
            class-name="file-preview-viewer"
            @error="handleRenderError"
          />
          <div v-else-if="!loading" class="preview-placeholder">
            <span class="preview-placeholder-icon" aria-hidden="true">
              <IconifyIcon :icon="placeholderIcon" />
            </span>
            <p class="preview-placeholder-title">
              {{
                renderError
                  ? $t('page.system.fileCenter.previewFailed')
                  : $t('page.system.fileCenter.previewUnavailable')
              }}
            </p>
            <p class="preview-placeholder-desc">
              {{
                renderError ||
                object.previewDisabledReason ||
                $t('page.system.fileCenter.previewUnsupported')
              }}
            </p>
            <Button
              v-if="canDownload"
              class="mt-1"
              size="sm"
              variant="outline"
              :disabled="downloading"
              @click="download"
            >
              <Spinner v-if="downloading" />
              <Download v-else />
              {{ $t('page.system.fileCenter.download') }}
            </Button>
          </div>
        </div>
      </div>
    </SheetContent>
  </Sheet>
</template>

<style scoped>
.preview-shell {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.preview-meta {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
  padding: 0.5rem 1rem;
  font-size: 0.75rem;
  color: hsl(var(--muted-foreground));
  border-bottom: 1px solid hsl(var(--border) / 60%);
}

.preview-meta-icon {
  display: inline-flex;
  font-size: 0.875rem;
  color: hsl(var(--primary));
}

.preview-meta-name {
  font-weight: 600;
  color: hsl(var(--foreground) / 85%);
}

.preview-meta-sep {
  color: hsl(var(--muted-foreground) / 50%);
}

.preview-meta-item {
  font-variant-numeric: tabular-nums;
}

.preview-meta-key {
  max-width: 42%;
  padding: 0.125rem 0.375rem;
  margin-left: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.6875rem;
  color: hsl(var(--muted-foreground) / 70%);
  white-space: nowrap;
  background: hsl(var(--muted) / 50%);
  border-radius: 0.25rem;
}

.preview-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  margin: 0.75rem;
  overflow: hidden;
  background: hsl(var(--muted) / 30%);
  border: 1px solid hsl(var(--border) / 60%);
  border-radius: 0.625rem;
}

/* 加载遮罩：不遮挡已有内容，只在载入时压一层半透明 */
.preview-loading {
  position: absolute;
  inset: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: center;
  background: hsl(var(--background) / 55%);
  backdrop-filter: blur(1px);
}

.preview-stage :deep(.file-preview-viewer) {
  height: 100%;
}

/* xlsx/docx/pptx 前端 Office 渲染器：撑满舞台，超宽超高内容在容器内滚动 */
.office-renderer {
  display: block;
  width: 100%;
  height: 100%;
  overflow: auto;
  background: hsl(var(--card));
}

.office-renderer :deep(> *) {
  min-height: 100%;
}

/* 不可预览 / 加载失败：舞台中央的说明与动作 */
.preview-placeholder {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 2rem;
  text-align: center;
}

.preview-placeholder-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  font-size: 1.25rem;
  color: hsl(var(--muted-foreground));
  background: hsl(var(--muted) / 70%);
  border-radius: 0.75rem;
}

.preview-placeholder-title {
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: hsl(var(--foreground) / 85%);
}

.preview-placeholder-desc {
  max-width: 32rem;
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.6;
  color: hsl(var(--muted-foreground));
}

@media (max-width: 639px) {
  .preview-meta-key {
    display: none;
  }
}
</style>
