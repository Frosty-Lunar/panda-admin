import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「桃花缘 / Blossom」
 * Source: ant-design .dumi ThemePreview/previewThemes/blossomTheme.ts
 *   token.colorPrimary = #ED4192
 *   token.borderRadius = 16
 *   Layout pink shell (#fff4fa / #fff7fb), ink #3f2330
 *
 * Expanded via anime archetype soft-depth compiler (full components + chromeCss + dark).
 */
const blossomRecipe: SkinRecipe = {
  id: 'blossom',
  label: '桃花缘',
  prompt: 'Ant Design 定制主题 桃花缘 Blossom',
  archetype: 'anime',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「桃花缘」：#ED4192 粉主色、粉壳 Layout、圆角 16（soft-depth 全组件 + 暗色）',
  mode: 'light',
  secondary: '#F78FB3',
  seed: {
    colorPrimary: '#ED4192',
    colorInfo: '#F78FB3',
    // Official Layout bodyBg / siderBg family
    colorBgBase: '#FFF4FA',
    colorBgContainer: '#FFFFFF',
    // Soft pink border (not pure primary) — closer to marketing page than hard pink stroke
    colorBorder: '#F3A6C8',
    colorTextBase: '#3F2330',
    colorError: '#E85D8A',
    colorSuccess: '#5EC4A0',
    colorWarning: '#FFB347',
    borderRadius: 16,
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

export { blossomRecipe };
