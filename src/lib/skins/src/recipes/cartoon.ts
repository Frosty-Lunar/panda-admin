import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「卡通 / Cartoon」
 * Source: ant-design ThemePreview/previewThemes/cartoonTheme.ts
 */
const cartoonRecipe: SkinRecipe = {
  id: 'cartoon',
  label: '卡通',
  prompt: 'Ant Design 定制主题 卡通 Cartoon',
  archetype: 'cartoon',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「卡通」：#225555 主色、奶油壳、黄顶栏、半径 18、厚描边去阴影（soft-depth + 暗色）',
  mode: 'light',
  secondary: '#9CD3D3',
  seed: {
    colorPrimary: '#225555',
    colorInfo: '#9CD3D3',
    colorBgBase: '#FAFAEE',
    colorBgContainer: '#FBF0D4',
    colorBorder: '#225555',
    colorTextBase: '#51463B',
    colorError: '#DA8787',
    colorSuccess: '#7A9E5A',
    colorWarning: '#E8B84A',
    borderRadius: 18,
    lineWidth: 2,
    controlHeight: 36,
    fontSize: 14,
  },
  layout: {
    sidebarWidth: 232,
    tabbarHeight: 44,
    tabbarStyle: 'plain',
  },
};

export { cartoonRecipe };
