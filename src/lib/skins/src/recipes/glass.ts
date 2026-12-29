import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「玻璃 / Glass」
 * Source: ant-design ThemePreview/previewThemes/glassTheme.ts
 * Official uses frosted rgba + blur classNames → enrich chromeCss
 */
const glassRecipe: SkinRecipe = {
  id: 'glass',
  label: '玻璃',
  prompt: 'Ant Design 定制主题 玻璃 Glass',
  archetype: 'enterprise',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「玻璃」：毛玻璃半透明壳、radius 12、#1677ff 主色、blur 面板（soft-depth + 暗色）',
  mode: 'light',
  secondary: '#69b1ff',
  seed: {
    colorPrimary: '#1677ff',
    colorInfo: '#1677ff',
    colorBgBase: '#dce9ff',
    colorBgContainer: '#eef5ff',
    colorBorder: '#a8c5f0',
    colorTextBase: '#0f1c33',
    colorError: '#ff4d4f',
    colorSuccess: '#52c41a',
    colorWarning: '#faad14',
    borderRadius: 12,
    lineWidth: 1,
    controlHeight: 36,
    fontSize: 14,
  },
  layout: {
    sidebarWidth: 228,
    tabbarHeight: 42,
    tabbarStyle: 'card',
  },
};

export { glassRecipe };
