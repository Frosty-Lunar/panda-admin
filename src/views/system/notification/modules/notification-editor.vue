<script lang="ts" setup>
import type {
  IDomEditor,
  IEditorConfig,
  IToolbarConfig,
} from '@wangeditor/editor';

import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';

import { IconifyIcon } from '@panda/icons';

import {
  createEditor,
  createToolbar,
  i18nChangeLanguage,
} from '@wangeditor/editor';

import { uploadFileApi } from '#/api/system/file';

import '@wangeditor/editor/dist/css/style.css';

interface Props {
  allowImageUpload?: boolean;
  minHeight?: number;
  placeholder?: string;
}

const props = withDefaults(defineProps<Props>(), {
  allowImageUpload: true,
  minHeight: 340,
  placeholder: '',
});

const modelValue = defineModel<string>({ default: '' });

/** wangeditor 内部用该占位 HTML 表示空内容 */
const EMPTY_HTML = '<p><br></p>';

i18nChangeLanguage('zh-CN');

const toolbarEl = ref<HTMLElement>();
const editorEl = ref<HTMLElement>();
const editorRef = shallowRef<IDomEditor>();
const toolbarRef = shallowRef<{ destroy: () => void }>();
const isFullscreen = ref(false);

/** 进入全屏前记录 body 原有的 overflow,退出时恢复（抽屉可能自己锁了滚动） */
let previousBodyOverflow = '';

function handleFullscreenKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isFullscreen.value) {
    event.stopPropagation();
    event.preventDefault();
    exitFullscreen();
  }
}

function enterFullscreen() {
  if (isFullscreen.value) return;
  isFullscreen.value = true;
  previousBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  window.addEventListener('keydown', handleFullscreenKeydown, true);
}

function exitFullscreen() {
  if (!isFullscreen.value) return;
  isFullscreen.value = false;
  document.body.style.overflow = previousBodyOverflow;
  window.removeEventListener('keydown', handleFullscreenKeydown, true);
}

function toggleFullscreen() {
  if (isFullscreen.value) {
    exitFullscreen();
  } else {
    enterFullscreen();
  }
}

/** 精简工具栏：只保留写通知真正用得上的动作，两组编辑 + 撤销 */
const toolbarConfig: Partial<IToolbarConfig> = {
  toolbarKeys: [
    'headerSelect',
    '|',
    'bold',
    'italic',
    'underline',
    'through',
    'color',
    'bgColor',
    'clearStyle',
    '|',
    'bulletedList',
    'numberedList',
    'todo',
    '|',
    'insertLink',
    'uploadImage',
    '|',
    'undo',
    'redo',
  ],
};

function buildEditorConfig(): Partial<IEditorConfig> {
  const config: Partial<IEditorConfig> = {
    placeholder: props.placeholder,
    MENU_CONF: {},
  };
  if (props.allowImageUpload) {
    (config.MENU_CONF as Record<string, unknown>).uploadImage = {
      allowedFileTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      maxFileSize: 5 * 1024 * 1024,
      async customUpload(
        file: File,
        insertFn: (url: string, alt?: string, href?: string) => void,
      ) {
        const result = await uploadFileApi(file, 'notification');
        insertFn(result.url, '', result.url);
      },
    };
  }
  return config;
}

function mountEditor(html: string) {
  if (!toolbarEl.value || !editorEl.value) return;
  editorRef.value = createEditor({
    selector: editorEl.value,
    html: html || EMPTY_HTML,
    config: buildEditorConfig(),
    mode: 'default',
  });
  toolbarRef.value = createToolbar({
    editor: editorRef.value,
    selector: toolbarEl.value,
    config: toolbarConfig,
    mode: 'default',
  });
  editorRef.value.on('change', () => {
    const ed = editorRef.value;
    if (!ed) return;
    const html = ed.getHtml();
    modelValue.value = html === EMPTY_HTML ? '' : html;
  });
}

function unmountEditor() {
  try {
    toolbarRef.value?.destroy();
  } catch {
    // 工具栏实例可能已被编辑器销毁连带清理
  }
  try {
    editorRef.value?.destroy();
  } catch {
    // 销毁失败不影响页面卸载
  }
  toolbarRef.value = undefined;
  editorRef.value = undefined;
}

onMounted(() => {
  mountEditor(modelValue.value);
});

// 外部赋值（如编辑回填）时同步进编辑器：优先 setHtml，不支持则重建实例
watch(modelValue, (value) => {
  const ed = editorRef.value;
  if (!ed) return;
  const next = value || EMPTY_HTML;
  if (next === ed.getHtml()) return;
  const maybeSetHtml = ed as unknown as {
    setHtml?: (html: string) => void;
  };
  if (typeof maybeSetHtml.setHtml === 'function') {
    maybeSetHtml.setHtml(next);
    return;
  }
  unmountEditor();
  mountEditor(next);
});

onBeforeUnmount(() => {
  exitFullscreen();
  unmountEditor();
});
</script>

<template>
  <div class="notification-editor" :class="{ 'is-fullscreen': isFullscreen }">
    <div class="editor-bar">
      <div ref="toolbarEl" class="editor-toolbar"></div>
      <button
        class="editor-fullscreen"
        type="button"
        :title="isFullscreen ? '退出全屏（Esc）' : '全屏编辑'"
        @click="toggleFullscreen"
      >
        <IconifyIcon
          :icon="isFullscreen ? 'lucide:minimize-2' : 'lucide:maximize-2'"
          class="editor-fullscreen-icon"
        />
      </button>
    </div>
    <div
      ref="editorEl"
      class="editor-content"
      :style="isFullscreen ? undefined : { height: `${props.minHeight}px` }"
    ></div>
    <div class="editor-footer">
      <span>支持 Ctrl+V 粘贴、拖拽图片直接上传（≤5MB）</span>
    </div>
  </div>
</template>

<style scoped>
.notification-editor {
  overflow: hidden;
  background: hsl(var(--card, var(--background)));
  border: 1px solid hsl(var(--border));
  border-radius: calc(var(--radius, 0.375rem) + 4px);
  transition: border-color 0.15s ease;
}

.notification-editor:focus-within {
  border-color: hsl(var(--primary) / 55%);
}

.editor-bar {
  position: relative;
  border-bottom: 1px solid hsl(var(--border) / 70%);
}

.editor-toolbar {
  padding-right: 2.25rem;
}

/* 全屏切换钮：悬于工具栏右缘，不挤占菜单图标 */
.editor-fullscreen {
  position: absolute;
  top: 50%;
  right: 0.375rem;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  color: hsl(var(--muted-foreground));
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: var(--radius, 0.375rem);
  transform: translateY(-50%);
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.editor-fullscreen:hover {
  color: hsl(var(--foreground));
  background: hsl(var(--accent));
}

.editor-fullscreen:focus-visible {
  outline: 2px solid hsl(var(--primary) / 50%);
  outline-offset: 1px;
}

.editor-fullscreen-icon {
  width: 1rem;
  height: 1rem;
}

/* 全屏编辑：铺满视口，工具栏/编辑区/提示条自排 */
.notification-editor.is-fullscreen {
  position: fixed;
  inset: 0;
  z-index: 2100;
  display: flex;
  flex-direction: column;
  background: hsl(var(--background));
  border: none;
  border-radius: 0;
}

.notification-editor.is-fullscreen:focus-within {
  border: none;
}

.notification-editor.is-fullscreen .editor-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.editor-footer {
  display: flex;
  justify-content: flex-end;
  padding: 0.25rem 0.75rem;
  font-size: 0.6875rem;
  color: hsl(var(--muted-foreground) / 75%);
  background: hsl(var(--accent) / 35%);
  border-top: 1px solid hsl(var(--border) / 55%);
}

/* ── wangeditor 默认亮色样式归入 panis 主题变量 ── */
:deep(.w-e-toolbar) {
  flex-wrap: wrap;
  row-gap: 2px;
  padding: 2px 4px;
  background: transparent;
  border-bottom: none;
}

:deep(.w-e-bar) {
  background: transparent;
}

:deep(.w-e-bar-item) {
  border-radius: var(--radius, 0.375rem);
  transition: background-color 0.15s ease;
}

:deep(.w-e-bar-item:hover) {
  background: hsl(var(--accent));
}

:deep(.w-e-bar-item .selected),
:deep(.w-e-bar-item-selected) {
  background: hsl(var(--primary) / 10%);
}

:deep(.w-e-text-container) {
  background: transparent;
}

:deep(.w-e-text-container [data-slate-editor]) {
  font-size: 0.8125rem;
  line-height: 1.75;
  color: hsl(var(--foreground));
}

:deep(.w-e-text-placeholder) {
  font-style: normal;
  color: hsl(var(--muted-foreground) / 60%);
}

:deep(.w-e-bar-item button svg) {
  fill: hsl(var(--muted-foreground));
  transition: fill 0.15s ease;
}

:deep(.w-e-bar-item button:hover svg) {
  fill: hsl(var(--foreground));
}

/* 暗色模式：反转工具栏图标亮度，编辑区文字随主题 */
.dark :deep(.w-e-bar-item button svg) {
  filter: invert(0.82);
}

:deep(.w-e-drop-panel) {
  background: hsl(var(--popover, var(--background)));
  border: 1px solid hsl(var(--border));
  border-radius: var(--radius, 0.375rem);
  box-shadow: 0 8px 24px hsl(0deg 0% 0% / 12%);
}
</style>
