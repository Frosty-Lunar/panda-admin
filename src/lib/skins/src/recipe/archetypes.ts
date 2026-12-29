import type { SkinArchetype, SkinRecipeLayout } from './types';

interface ArchetypePreset {
  description: string;
  //* * Legacy: never pin light for shipped skins — all support dark. */
  forceLight: boolean;
  /** Prefer thick borders / playful chrome */
  heavyChrome: boolean;
  label: string;
  layout: Required<SkinRecipeLayout> & {
    navigationStyle: 'plain' | 'rounded';
    radiusRem: string;
  };
  /** Default seed fills when AI only provides colorPrimary */
  seedDefaults: {
    borderRadius: number;
    colorBgBase: string;
    colorBgContainer: string;
    colorError: string;
    colorSuccess: string;
    colorTextBase: string;
    colorWarning: string;
    controlHeight: number;
    fontSize: number;
    lineWidth: number;
  };
}

/**
 * Archetypes encode *personality* beyond hue so 毕设 skins do not all look
 * like “same admin + different primary”.
 */
const ARCHETYPE_PRESETS: Record<SkinArchetype, ArchetypePreset> = {
  enterprise: {
    label: 'Enterprise',
    description: '冷色企业后台：侧栏、中等圆角、chrome 标签',
    forceLight: false,
    heavyChrome: false,
    layout: {
      compact: false,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
      navigationStyle: 'rounded',
      radiusRem: '0.5',
      sidebarWidth: 224,
      tabbarHeight: 36,
      tabbarStyle: 'chrome',
    },
    seedDefaults: {
      borderRadius: 8,
      colorBgBase: '#F5F7FA',
      colorBgContainer: '#FFFFFF',
      colorError: '#F5222D',
      colorSuccess: '#52C41A',
      colorTextBase: '#1F1F1F',
      colorWarning: '#FAAD14',
      controlHeight: 32,
      fontSize: 14,
      lineWidth: 1,
    },
  },
  cartoon: {
    label: 'Cartoon',
    description: '类 Ant Design 卡通：暖底、厚描边、大圆角、去阴影',
    forceLight: false,
    heavyChrome: true,
    layout: {
      compact: false,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
      navigationStyle: 'rounded',
      radiusRem: '1.125',
      sidebarWidth: 232,
      tabbarHeight: 44,
      tabbarStyle: 'plain',
    },
    seedDefaults: {
      borderRadius: 18,
      colorBgBase: '#F5E8C0',
      colorBgContainer: '#FBF0D4',
      colorError: '#DA8787',
      colorSuccess: '#6B9E4A',
      colorTextBase: '#51463B',
      colorWarning: '#E8B84A',
      controlHeight: 36,
      fontSize: 14,
      lineWidth: 2,
    },
  },
  anime: {
    label: 'Anime Cute',
    description:
      '二次元可爱：粉蓝主辅、大圆角、轻快浅底（对标 Ant Design AI 示例）',
    forceLight: false,
    heavyChrome: true,
    layout: {
      compact: false,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
      navigationStyle: 'rounded',
      radiusRem: '1',
      sidebarWidth: 228,
      tabbarHeight: 42,
      tabbarStyle: 'card',
    },
    seedDefaults: {
      borderRadius: 16,
      colorBgBase: '#FFF5FA',
      colorBgContainer: '#FFFFFF',
      colorError: '#F071A5',
      colorSuccess: '#5EC4A0',
      colorTextBase: '#3D2C3E',
      colorWarning: '#FFB347',
      controlHeight: 36,
      fontSize: 14,
      lineWidth: 2,
    },
  },
  medical: {
    label: 'Medical Clean',
    description: '医疗健康：青绿可信、大留白、克制圆角',
    forceLight: false,
    heavyChrome: false,
    layout: {
      compact: false,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
      navigationStyle: 'rounded',
      radiusRem: '0.625',
      sidebarWidth: 220,
      tabbarHeight: 38,
      tabbarStyle: 'plain',
    },
    seedDefaults: {
      borderRadius: 10,
      colorBgBase: '#F2FAF8',
      colorBgContainer: '#FFFFFF',
      colorError: '#E85D5D',
      colorSuccess: '#2BB673',
      colorTextBase: '#1A2E2A',
      colorWarning: '#E6A23C',
      controlHeight: 34,
      fontSize: 14,
      lineWidth: 1,
    },
  },
  finance: {
    label: 'Finance Trust',
    description: '金融政务：深蓝主色、紧凑、chrome 标签、偏正式',
    forceLight: false,
    heavyChrome: false,
    layout: {
      compact: true,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
      navigationStyle: 'plain',
      radiusRem: '0.375',
      sidebarWidth: 216,
      tabbarHeight: 34,
      tabbarStyle: 'chrome',
    },
    seedDefaults: {
      borderRadius: 6,
      colorBgBase: '#F0F3F8',
      colorBgContainer: '#FFFFFF',
      colorError: '#CF1322',
      colorSuccess: '#389E0D',
      colorTextBase: '#0B1F33',
      colorWarning: '#D48806',
      controlHeight: 30,
      fontSize: 13,
      lineWidth: 1,
    },
  },
  education: {
    label: 'Education Warm',
    description: '教育培训：靛蓝 + 暖橙点缀、舒适圆角',
    forceLight: false,
    heavyChrome: false,
    layout: {
      compact: false,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
      navigationStyle: 'rounded',
      radiusRem: '0.75',
      sidebarWidth: 228,
      tabbarHeight: 40,
      tabbarStyle: 'card',
    },
    seedDefaults: {
      borderRadius: 12,
      colorBgBase: '#F7F5FF',
      colorBgContainer: '#FFFFFF',
      colorError: '#E35D6A',
      colorSuccess: '#49B675',
      colorTextBase: '#2A2440',
      colorWarning: '#F0A202',
      controlHeight: 34,
      fontSize: 14,
      lineWidth: 1,
    },
  },
  night: {
    label: 'Night Geek',
    description: '极客暗色：深底青光、小圆角、偏紧凑',
    forceLight: false,
    heavyChrome: false,
    layout: {
      compact: true,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
      navigationStyle: 'plain',
      radiusRem: '0.375',
      sidebarWidth: 220,
      tabbarHeight: 34,
      tabbarStyle: 'brisk',
    },
    seedDefaults: {
      borderRadius: 6,
      colorBgBase: '#0F1419',
      colorBgContainer: '#1A2332',
      colorError: '#F07178',
      colorSuccess: '#7FD962',
      colorTextBase: '#E6EDF3',
      colorWarning: '#FFCC66',
      controlHeight: 30,
      fontSize: 13,
      lineWidth: 1,
    },
  },
};

function getArchetypePreset(archetype: SkinArchetype): ArchetypePreset {
  return ARCHETYPE_PRESETS[archetype];
}

export { ARCHETYPE_PRESETS, getArchetypePreset };
export type { ArchetypePreset };
