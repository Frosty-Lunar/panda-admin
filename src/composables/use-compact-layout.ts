import type { DensityType } from '@panda/types';

import { watch } from 'vue';

import { preferences, updatePreferences } from '@panda/preferences';

interface DensityPreset {
  compact: boolean;
  fontSize: number;
  headerHeight: number;
  menuItemHeight: number;
  sidebarWidth: number;
  tabbarHeight: number;
}

/**
 * 五档界面密度（panis 风格）：
 * - 组件层：antdv compactAlgorithm（见 app.vue tokenTheme）随 compact 联动
 * - 框架层：顶栏 / 侧栏 / 页签尺寸在此收紧
 * - 字号：同步 theme.fontSize
 */
export const DENSITY_PRESETS: Record<DensityType, DensityPreset> = {
  'ultra-compact': {
    compact: true,
    fontSize: 12,
    headerHeight: 38,
    menuItemHeight: 30,
    sidebarWidth: 220,
    tabbarHeight: 30,
  },
  compact: {
    compact: true,
    fontSize: 13,
    headerHeight: 40,
    menuItemHeight: 32,
    sidebarWidth: 244,
    tabbarHeight: 34,
  },
  standard: {
    compact: false,
    // 参考站（Panis）标准档根字号是 16px；此前 14px 会让全站元素整体小一圈
    fontSize: 16,
    headerHeight: 48,
    menuItemHeight: 36,
    sidebarWidth: 272,
    tabbarHeight: 40,
  },
  comfortable: {
    compact: false,
    fontSize: 17,
    headerHeight: 52,
    menuItemHeight: 38,
    sidebarWidth: 288,
    tabbarHeight: 42,
  },
  loose: {
    compact: false,
    fontSize: 18,
    headerHeight: 56,
    menuItemHeight: 40,
    sidebarWidth: 304,
    tabbarHeight: 44,
  },
};

export function applyDensity(density: DensityType) {
  const preset = DENSITY_PRESETS[density] ?? DENSITY_PRESETS.standard;
  updatePreferences({
    app: { compact: preset.compact, density },
    header: { height: preset.headerHeight },
    sidebar: { width: preset.sidebarWidth },
    tabbar: { height: preset.tabbarHeight },
    theme: { fontSize: preset.fontSize },
  });
  document.documentElement.classList.toggle('app-compact', preset.compact);
  document.documentElement.dataset.density = density;
  // 侧栏菜单行高（见 styles/panis.css 的 .panda-menu.is-vertical）
  document.documentElement.style.setProperty(
    '--panda-menu-item-height',
    `${preset.menuItemHeight}px`,
  );
}

export function useCompactLayout() {
  watch(
    () => preferences.app.density,
    (density) => {
      applyDensity(density ?? 'standard');
    },
    { immediate: true },
  );
}
