import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「MUI」
 * Source: ant-design ThemePreview/previewThemes/muiTheme.ts
 *   colorPrimary #1976d2, radius 4, Material blue header
 */
const muiRecipe: SkinRecipe = {
  id: 'mui',
  label: 'MUI',
  prompt: 'Ant Design 定制主题 MUI Material',
  archetype: 'enterprise',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「MUI」：#1976d2 主色、蓝顶栏、半径 4、Material 阴影/大写按钮（soft-depth + 暗色）',
  mode: 'light',
  secondary: '#0288d1',
  seed: {
    colorPrimary: '#1976d2',
    colorInfo: '#0288d1',
    colorBgBase: '#f5f5f5',
    colorBgContainer: '#ffffff',
    colorBorder: '#e0e0e0',
    colorTextBase: '#212121',
    colorError: '#d32f2f',
    colorSuccess: '#2e7d32',
    colorWarning: '#ed6c02',
    borderRadius: 4,
    lineWidth: 1,
    controlHeight: 36,
    fontSize: 14,
  },
  layout: {
    sidebarWidth: 240,
    tabbarHeight: 40,
    tabbarStyle: 'chrome',
  },
};

export { muiRecipe };
