import type { SkinPack } from '../types';

/**
 * Soft / cartoon-inspired skin.
 * Token values adapted from Ant Design homepage cartoonTheme
 * (https://ant.design — 定制主题预览「卡通」).
 *
 * Not a 1:1 marketing page (no dumpling wallpaper required for admin),
 * but component chrome: cream surface, thick teal border, large radius, no shadow.
 */
const softSkin: SkinPack = {
  id: 'soft',
  label: 'Soft Cartoon',
  source: 'builtin',
  forceLight: false,
  description:
    '类 Ant Design 卡通：奶油底、深青描边、大圆角、去阴影（管理端可用版）',
  preferences: {
    app: {
      compact: false,
      contentCompact: 'wide',
      layout: 'sidebar-nav',
    },
    breadcrumb: {
      styleType: 'normal',
    },
    navigation: {
      styleType: 'rounded',
    },
    sidebar: {
      width: 232,
    },
    tabbar: {
      enable: true,
      // 默认 38 对 soft 大圆角/厚描边偏扁；44 与 50 顶栏比例更顺
      height: 44,
      styleType: 'plain',
    },
    theme: {
      // custom: avoid builtin pink palette fighting cartoon cream
      builtinType: 'custom',
      // #DA8787
      colorDestructive: 'hsl(0 53% 69%)',
      // #225555
      colorPrimary: 'hsl(180 43% 23%)',
      // soft green
      colorSuccess: 'hsl(95 35% 45%)',
      // soft amber
      colorWarning: 'hsl(42 84% 61%)',
      mode: 'light',
      // 18px ≈ 1.125rem
      radius: '1.125',
      semiDarkHeader: false,
      semiDarkSidebar: false,
      semiDarkSidebarSub: false,
    },
  },
  antd: {
    // Mirrors ant-design .dumi cartoonTheme.ts seed + components
    token: {
      borderRadius: 18,
      borderRadiusLG: 18,
      borderRadiusSM: 18,
      borderRadiusXS: 12,
      colorBgBase: '#F5E8C0',
      colorBgContainer: '#FBF0D4',
      colorBgElevated: '#FBF0D4',
      colorBgLayout: '#F5E8C0',
      colorBorder: '#225555',
      colorBorderSecondary: '#88BBBB',
      colorError: '#DA8787',
      colorInfo: '#9CD3D3',
      colorInfoBorder: '#225555',
      colorPrimary: '#225555',
      // 压住 primary 浅色阶，避免 Select focus 变成默认浅蓝
      colorPrimaryBg: '#D9EEEE',
      colorPrimaryBgHover: '#C5E0E0',
      colorPrimaryBorder: '#225555',
      colorPrimaryBorderHover: '#225555',
      colorPrimaryHover: '#2A6A6A',
      colorPrimaryActive: '#1A4444',
      colorPrimaryText: '#225555',
      colorText: '#51463B',
      colorTextBase: '#51463B',
      colorTextSecondary: '#6B5F52',
      colorTextPlaceholder: '#8A7E70',
      colorFillSecondary: 'rgb(34 85 85 / 6%)',
      colorFillTertiary: 'rgb(34 85 85 / 4%)',
      colorFillQuaternary: 'rgb(34 85 85 / 3%)',
      controlItemBgActive: '#CBC4AF',
      controlItemBgActiveHover: '#C0B5A0',
      controlItemBgHover: 'rgb(34 85 85 / 8%)',
      // 外 outline/光晕易被 FormItem overflow 裁成方角；soft 统一用描边反馈
      controlOutline: 'transparent',
      controlOutlineWidth: 0,
      controlHeight: 36,
      controlHeightLG: 40,
      controlHeightSM: 28,
      fontSize: 14,
      lineWidth: 2,
      lineWidthBold: 2,
    },
    components: {
      Alert: {
        borderRadiusLG: 18,
      },
      Button: {
        borderRadius: 18,
        dangerShadow: 'none',
        defaultShadow: 'none',
        primaryShadow: 'none',
      },
      Card: {
        // 与页底 SHELL 同色，靠 border 分层（勿用浅 PAPER 铺整卡）
        colorBgContainer: '#F5E8C0',
        borderRadiusLG: 18,
      },
      Input: {
        borderRadius: 18,
        activeBorderColor: '#1A4444',
        hoverBorderColor: '#225555',
        activeBg: '#FBF0D4',
        hoverBg: '#FFF6DD',
        // 禁止外发光：父级 overflow 会把光晕裁成四角方角
        activeShadow: 'none',
        colorBgContainer: '#FBF0D4',
        errorActiveShadow: 'none',
        errorBorderColor: '#DA8787',
        warningBorderColor: '#F6D878',
        paddingBlock: 6,
        paddingInline: 14,
      },
      InputNumber: {
        borderRadius: 18,
        activeBorderColor: '#1A4444',
        hoverBorderColor: '#225555',
        activeShadow: 'none',
        handleBorderColor: '#88BBBB',
      },
      Layout: {
        bodyBg: '#F5E8C0',
        footerBg: '#F5E8C0',
        headerBg: '#F5E8C0',
        headerColor: '#51463B',
        siderBg: '#F5E8C0',
        triggerBg: '#EED9A8',
        triggerColor: '#51463B',
      },
      Menu: {
        activeBarBorderWidth: 0,
        itemBg: 'transparent',
        itemHoverBg: 'rgb(34 85 85 / 8%)',
        itemSelectedBg: 'rgb(34 85 85 / 12%)',
        itemSelectedColor: '#225555',
        subMenuItemBg: 'transparent',
      },
      Modal: {
        borderRadiusLG: 18,
        boxShadow: 'none',
        contentBg: '#FBF0D4',
        headerBg: '#FBF0D4',
      },
      Notification: {
        colorErrorBg: '#F3D0C8',
        colorInfoBg: '#D9EEEE',
        colorSuccessBg: '#E0EECF',
        colorWarningBg: '#FFF1B8',
      },
      Progress: {
        circleTextColor: '#51463B',
        defaultColor: '#225555',
        remainingColor: '#CBC4AF',
      },
      Select: {
        borderRadius: 18,
        // 避免 focus/open 落到 antd 默认浅蓝底
        optionActiveBg: 'rgb(34 85 85 / 8%)',
        optionSelectedBg: '#CBC4AF',
        selectorBg: '#FBF0D4',
        colorBgContainer: '#FBF0D4',
        hoverBorderColor: '#225555',
        activeBorderColor: '#225555',
        clearBg: '#FBF0D4',
        multipleItemBg: '#EED9A8',
      },
      DatePicker: {
        borderRadius: 18,
        cellActiveWithRangeBg: 'rgb(34 85 85 / 12%)',
        cellHoverBg: 'rgb(34 85 85 / 8%)',
        hoverBorderColor: '#225555',
        activeBorderColor: '#225555',
      },
      Checkbox: {
        borderRadiusSM: 6,
        colorBgContainer: '#FBF0D4',
      },
      Radio: {
        colorBgContainer: '#FBF0D4',
      },
      Table: {
        borderRadius: 18,
        headerBg: '#EED9A8',
        headerColor: '#51463B',
        rowHoverBg: 'rgb(34 85 85 / 8%)',
      },
      Tag: {
        borderRadiusSM: 12,
      },
      Tooltip: {
        borderRadius: 8,
        colorBgSpotlight: '#51463B',
      },
      Dropdown: {
        borderRadiusLG: 18,
        colorBgElevated: '#FBF0D4',
        controlItemBgHover: 'rgb(34 85 85 / 8%)',
        controlItemBgActive: '#CBC4AF',
      },
      Popover: {
        borderRadiusLG: 18,
        colorBgElevated: '#FBF0D4',
      },
      TreeSelect: {
        borderRadius: 18,
        nodeHoverBg: 'rgb(34 85 85 / 8%)',
        nodeSelectedBg: '#CBC4AF',
      },
      Cascader: {
        borderRadius: 18,
        optionSelectedBg: '#CBC4AF',
      },
      Pagination: {
        borderRadius: 12,
        itemActiveBg: 'rgb(34 85 85 / 12%)',
      },
    },
  },
  /**
   * Light shell pins (HSL components). Cleared on dark toggle via syncSkinShellVars
   * so framework \.dark\ surfaces win — never leave cream shell stuck in dark mode.
   */
  cssVars: {
    // Surfaces only — brand colors stay on preferences / soft.css so dark
    // brand accents are not re-pinned as deep-teal inline styles.
    '--background': '45 73% 86%',
    '--background-deep': '45 73% 86%',
    '--card': '45 73% 86%',
    '--muted': '42 68% 80%',
    '--accent': '42 55% 84%',
    '--accent-hover': '42 50% 82%',
    '--sidebar': '45 73% 86%',
    '--sidebar-deep': '43 60% 80%',
    '--menu': '45 73% 86%',
    '--header': '45 73% 86%',
    '--border': '180 28% 45%',
    '--input': '180 30% 45%',
    '--input-background': '44 80% 91%',
  },
  /**
   * Soft analytics palette — cream shell + deep teal, no cold neon.
   * G2 series + overview metrics consume these hex values.
   */
  dashboard: {
    chartPalette: [
      '#225555',
      '#9CD3D3',
      '#E8B84A',
      '#88BBBB',
      '#6B9E4A',
      '#DA8787',
    ],
    danger: '#DA8787',
    metrics: ['#225555', '#2A6A6A', '#E8B84A', '#88BBBB', '#6B9E4A', '#DA8787'],
    primary: '#225555',
    secondary: '#9CD3D3',
    stroke: '#FBF0D4',
    success: '#6B9E4A',
    warning: '#E8B84A',
  },
};

export { softSkin };
