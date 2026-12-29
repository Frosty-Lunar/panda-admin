<script lang="ts" setup>
import { computed, watch } from 'vue';

import { preferences, usePreferences } from '@panda/preferences';
import { applySkinPackToDocument } from '@panda/skins';

import { Toaster } from '@panda-core/shadcn-ui';

import { activeSkinRef } from '#/active-skin';
import { useCompactLayout } from '#/composables/use-compact-layout';

defineOptions({ name: 'App' });

const { isDark } = usePreferences();

// 深度紧凑：框架层（顶栏/侧栏/页签尺寸）随 preferences.app.compact 收紧
useCompactLayout();

/** forceLight is a rare escape hatch; shipped skins leave this false so dark works. */
const forceLight = computed(() => Boolean(activeSkinRef.value?.forceLight));

/**
 * 主题落地全部走 CSS 变量：
 * 皮肤包的 `cssVars` 写到 `<html>` 上，shadcn 设计令牌（`--primary` / `--radius` …）
 * 由 `@panda-core/design` 在 `:root` 与 `.dark` 下分别定义，因此深浅色只需切换 `html.dark`。
 *
 * 这里不再维护 antd 的 ThemeConfig —— 之前那套 token/algorithm 是为了对齐紧凑控件与
 * 表头配色，现在同样的视觉由设计令牌与 `build/tailwind/theme.css` 负责。
 */
watch(
  [isDark, activeSkinRef],
  ([dark, pack]) => {
    if (!pack) return;
    if (pack.forceLight) {
      document.documentElement.classList.remove('dark');
      applySkinPackToDocument(pack, { isDark: false });
      return;
    }
    applySkinPackToDocument(pack, { isDark: dark });
  },
  { immediate: true },
);

/** 用户可调的字号 / 密度直接写回根节点，供设计令牌里的 `--font-size` 等读取 */
watch(
  () => [preferences.theme.fontSize, preferences.app.compact] as const,
  ([fontSize, compact]) => {
    const root = document.documentElement;
    if (fontSize) {
      root.style.setProperty('--font-size', `${fontSize}px`);
    }
    root.classList.toggle('compact', Boolean(compact));
  },
  { immediate: true },
);

void forceLight.value;
</script>

<template>
  <RouterView />
  <Toaster position="top-center" rich-colors />
</template>
