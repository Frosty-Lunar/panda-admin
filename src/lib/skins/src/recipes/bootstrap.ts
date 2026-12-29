import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「Bootstrap」
 * Source: ant-design ThemePreview/previewThemes/bootstrapTheme.ts
 */
const bootstrapRecipe: SkinRecipe = {
  id: 'bootstrap',
  label: 'Bootstrap',
  prompt: 'Ant Design 定制主题 Bootstrap',
  archetype: 'enterprise',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「Bootstrap」：#337ab7 主色、#f8f9fa 底、半径 4、渐变按钮（soft-depth + 暗色）',
  mode: 'light',
  secondary: '#3a87ad',
  seed: {
    colorPrimary: '#337ab7',
    colorInfo: '#3a87ad',
    colorBgBase: '#f8f9fa',
    colorBgContainer: '#ffffff',
    colorBorder: '#dee2e6',
    colorTextBase: '#212529',
    colorError: '#d9534f',
    colorSuccess: '#5cb85c',
    colorWarning: '#f0ad4e',
    borderRadius: 4,
    lineWidth: 1,
    controlHeight: 34,
    fontSize: 14,
  },
  layout: {
    sidebarWidth: 224,
    tabbarHeight: 38,
    tabbarStyle: 'chrome',
  },
};

export { bootstrapRecipe };
