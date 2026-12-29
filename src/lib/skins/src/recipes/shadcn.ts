import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「shadcn」
 * Source: ant-design ThemePreview/previewThemes/shadcnTheme.ts
 */
const shadcnRecipe: SkinRecipe = {
  id: 'shadcn',
  label: 'shadcn',
  prompt: 'Ant Design 定制主题 shadcn',
  archetype: 'enterprise',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「shadcn」：锌灰主色 #18181b、干净描边、radius 10（soft-depth + 暗色）',
  mode: 'light',
  secondary: '#525252',
  seed: {
    colorPrimary: '#18181b',
    colorInfo: '#262626',
    colorBgBase: '#fafafa',
    colorBgContainer: '#ffffff',
    colorBorder: '#e4e4e7',
    colorTextBase: '#18181b',
    colorError: '#ef4444',
    colorSuccess: '#22c55e',
    colorWarning: '#f97316',
    borderRadius: 10,
    lineWidth: 1,
    controlHeight: 36,
    fontSize: 14,
  },
  layout: {
    sidebarWidth: 232,
    tabbarHeight: 40,
    tabbarStyle: 'plain',
  },
};

export { shadcnRecipe };
