import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「插画 / Illustration」
 * Source: ant-design ThemePreview/previewThemes/illustrationTheme.ts
 */
const illustrationRecipe: SkinRecipe = {
  id: 'illustration',
  label: '插画',
  prompt: 'Ant Design 定制主题 插画 Illustration',
  archetype: 'cartoon',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「插画」：#52C41A 主色、暖纸底 #FFF9F0、粉侧栏、线宽 3、大控件（soft-depth + 暗色）',
  mode: 'light',
  secondary: '#4DABF7',
  seed: {
    colorPrimary: '#52C41A',
    colorInfo: '#4DABF7',
    colorBgBase: '#FFF9F0',
    colorBgContainer: '#FFFFFF',
    colorBorder: '#2C2C2C',
    colorTextBase: '#2C2C2C',
    colorError: '#FA5252',
    colorSuccess: '#51CF66',
    colorWarning: '#FFD93D',
    borderRadius: 12,
    lineWidth: 3,
    controlHeight: 40,
    fontSize: 15,
  },
  layout: {
    sidebarWidth: 236,
    tabbarHeight: 44,
    tabbarStyle: 'card',
  },
};

export { illustrationRecipe };
