import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「极客 / Geek」
 * Source: ant-design .dumi ThemePreview/previewThemes/geekTheme.ts
 *   darkAlgorithm, colorPrimary #39ff14, borderRadius 0, lineWidth 2
 *   Layout #030603 / #051105, neon glow via classNames → chromeCss
 */
const geekRecipe: SkinRecipe = {
  id: 'geek',
  label: '极客',
  prompt: 'Ant Design 定制主题 极客 Geek 荧光绿 暗色',
  archetype: 'night',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「极客」：#39FF14 荧光绿、直角、厚描边、暗底霓虹光晕（soft-depth + 暗色壳）',
  mode: 'dark',
  secondary: '#7CFF6B',
  seed: {
    colorPrimary: '#39FF14',
    colorInfo: '#39FF14',
    colorBgBase: '#030603',
    colorBgContainer: '#051105',
    colorBorder: '#39FF14',
    colorTextBase: '#39FF14',
    colorError: '#FF4D4F',
    colorSuccess: '#39FF14',
    colorWarning: '#FADB14',
    borderRadius: 0,
    lineWidth: 2,
    controlHeight: 34,
    fontSize: 13,
  },
  layout: {
    compact: true,
    sidebarWidth: 220,
    tabbarHeight: 34,
    tabbarStyle: 'brisk',
  },
};

export { geekRecipe };
