import type { SkinRecipe } from '../recipe/types';

/**
 * Ant Design homepage 「知识协作 / Document / Lark」
 * Source: ant-design ThemePreview/previewThemes/larkTheme.ts
 */
const larkRecipe: SkinRecipe = {
  id: 'lark',
  label: '知识协作',
  prompt: 'Ant Design 定制主题 知识协作 Lark 飞书绿',
  archetype: 'enterprise',
  source: 'recipe',
  description:
    '对标 Ant Design 官网「知识协作」：#00B96B 飞书绿、#f7fbf8 底、半径 4、文档协作气质（soft-depth + 暗色）',
  mode: 'light',
  secondary: '#36cfc9',
  seed: {
    colorPrimary: '#00B96B',
    colorInfo: '#00B96B',
    colorBgBase: '#f7fbf8',
    colorBgContainer: '#ffffff',
    colorBorder: '#d9ebe1',
    colorTextBase: '#1f2329',
    colorError: '#f54a45',
    colorSuccess: '#00B96B',
    colorWarning: '#ff8800',
    borderRadius: 4,
    lineWidth: 1,
    controlHeight: 34,
    fontSize: 14,
  },
  layout: {
    sidebarWidth: 220,
    tabbarHeight: 38,
    tabbarStyle: 'plain',
  },
};

export { larkRecipe };
