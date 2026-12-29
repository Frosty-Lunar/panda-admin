import type { SkinPack } from '../types';

/**
 * Ant Design homepage themes often use antd-style classNames for personality
 * (uppercase MUI buttons, Bootstrap gradients, glass blur, illustration ink).
 * Recipe compile covers soft-depth shell; these enrichers append chrome + component pins.
 */

function withChrome(base: SkinPack, extra: string): SkinPack {
  return {
    ...base,
    chromeCss: `${base.chromeCss || ''}\n${extra}`,
  };
}

function enrichMuiPack(base: SkinPack): SkinPack {
  const id = 'mui';
  const primary = '#1976d2';
  const paper = '#ffffff';
  const shell = '#f5f5f5';
  const ink = 'rgba(33, 33, 33, 0.87)';
  const root = `html[data-skin='${id}']`;
  const light = `${root}:not(.dark)`;
  const dark = `${root}.dark`;

  const chrome = `
/* —— MUI (official muiTheme) —— */
${light} .panda-layout-header,
${light} header,
${light} .bg-header {
  color: #ffffff !important;
  background-color: ${primary} !important;
  border-block-end-color: transparent !important;
}
${light} .ant-btn,
${dark} .ant-btn {
  font-weight: 500 !important;
  text-transform: uppercase !important;
  letter-spacing: 0.02857em !important;
}
${light} .ant-btn-primary {
  box-shadow: 0px 3px 1px -2px rgba(0,0,0,0.2), 0px 2px 2px 0px rgba(0,0,0,0.14), 0px 1px 5px 0px rgba(0,0,0,0.12) !important;
}
${light} .ant-btn-default,
${light} .ant-btn-variant-outlined {
  color: ${ink} !important;
  background: ${paper} !important;
  border: 1px solid rgba(0, 0, 0, 0.23) !important;
}
${light} .ant-input,
${light} .ant-input-affix-wrapper,
${light} .ant-select-selector,
${light} .ant-picker {
  border-color: rgba(0, 0, 0, 0.23) !important;
  border-radius: 4px !important;
}
${light} .ant-card {
  border-radius: 4px !important;
  box-shadow: 0px 2px 1px -1px rgba(0,0,0,0.2), 0px 1px 1px 0px rgba(0,0,0,0.14), 0px 1px 3px 0px rgba(0,0,0,0.12) !important;
}
`;

  return withChrome(
    {
      ...base,
      id,
      label: base.label || 'MUI',
      antd: {
        ...base.antd,
        token: {
          ...base.antd?.token,
          borderRadius: 4,
          borderRadiusLG: 6,
          borderRadiusSM: 2,
          borderRadiusXS: 1,
          colorPrimary: primary,
          colorInfo: '#0288d1',
          colorSuccess: '#2e7d32',
          colorWarning: '#ed6c02',
          colorError: '#d32f2f',
          colorTextBase: '#212121',
          colorBgBase: '#fafafa',
          colorBgContainer: paper,
          colorBgLayout: shell,
          colorBorder: '#e0e0e0',
          fontFamily:
            '"Roboto", "Helvetica", "Arial", -apple-system, BlinkMacSystemFont, sans-serif',
        },
        components: {
          ...base.antd?.components,
          Layout: {
            bodyBg: shell,
            footerBg: shell,
            headerBg: primary,
            headerColor: '#ffffff',
            siderBg: paper,
            triggerBg: '#eeeeee',
            triggerColor: ink,
          },
          Button: {
            ...base.antd?.components?.Button,
            borderRadius: 4,
            fontWeight: 500,
            primaryShadow:
              '0px 3px 1px -2px rgba(0,0,0,0.2), 0px 2px 2px 0px rgba(0,0,0,0.14), 0px 1px 5px 0px rgba(0,0,0,0.12)',
          },
          Card: {
            ...base.antd?.components?.Card,
            borderRadiusLG: 4,
          },
          Progress: {
            circleTextColor: ink,
            defaultColor: primary,
            remainingColor: 'rgba(0,0,0,0.08)',
          },
        },
      },
      dashboard: {
        chartPalette: [
          '#1976d2',
          '#2e7d32',
          '#ed6c02',
          '#d32f2f',
          '#0288d1',
          '#7b1fa2',
        ],
        danger: '#d32f2f',
        metrics: [
          '#1976d2',
          '#2e7d32',
          '#ed6c02',
          '#d32f2f',
          '#0288d1',
          '#7b1fa2',
        ],
        primary,
        secondary: '#0288d1',
        stroke: paper,
        success: '#2e7d32',
        warning: '#ed6c02',
      },
    },
    chrome,
  );
}

function enrichShadcnPack(base: SkinPack): SkinPack {
  const id = 'shadcn';
  const primary = '#18181b';
  const zinc = '#262626';
  const border = '#e4e4e7';
  const shell = '#fafafa';
  const paper = '#ffffff';
  const root = `html[data-skin='${id}']`;
  const light = `${root}:not(.dark)`;
  const dark = `${root}.dark`;

  const chrome = `
/* —— shadcn (official shadcnTheme) —— */
${light} .ant-btn-primary,
${light} .ant-btn-variant-solid {
  color: #ffffff !important;
  background: ${primary} !important;
  border: 1px solid ${primary} !important;
  font-weight: 500 !important;
  box-shadow: none !important;
}
${light} .ant-btn-default,
${light} .ant-btn-variant-outlined {
  color: ${primary} !important;
  background: ${paper} !important;
  border: 1px solid ${border} !important;
  font-weight: 500 !important;
}
${light} .ant-input,
${light} .ant-input-affix-wrapper,
${light} .ant-select-selector,
${light} .ant-picker {
  border-color: ${border} !important;
  border-radius: 8px !important;
}
${light} .ant-card {
  border: 1px solid ${border} !important;
  border-radius: 10px !important;
  box-shadow: 0 1px 3px 0 rgba(0,0,0,0.1), 0 1px 2px -1px rgba(0,0,0,0.1) !important;
}
${dark} .ant-btn-primary,
${dark} .ant-btn-variant-solid {
  color: ${primary} !important;
  background: #fafafa !important;
  border-color: #fafafa !important;
}
`;

  return withChrome(
    {
      ...base,
      id,
      label: base.label || 'shadcn',
      antd: {
        ...base.antd,
        token: {
          ...base.antd?.token,
          borderRadius: 10,
          borderRadiusLG: 14,
          borderRadiusSM: 6,
          borderRadiusXS: 2,
          colorPrimary: primary,
          colorInfo: zinc,
          colorSuccess: '#22c55e',
          colorWarning: '#f97316',
          colorError: '#ef4444',
          colorTextBase: zinc,
          colorBgBase: paper,
          colorBgContainer: paper,
          colorBgLayout: shell,
          colorBorder: '#e5e5e5',
        },
        components: {
          ...base.antd?.components,
          Layout: {
            bodyBg: shell,
            footerBg: shell,
            headerBg: paper,
            headerColor: primary,
            siderBg: paper,
            triggerBg: '#f4f4f5',
            triggerColor: primary,
          },
          Button: {
            ...base.antd?.components?.Button,
            primaryShadow: 'none',
            defaultShadow: 'none',
            dangerShadow: 'none',
            borderRadius: 8,
            fontWeight: 500,
          },
          Progress: {
            circleTextColor: zinc,
            defaultColor: primary,
            remainingColor: 'rgba(24, 24, 27, 0.08)',
          },
        },
      },
      dashboard: {
        chartPalette: [
          '#18181b',
          '#22c55e',
          '#f97316',
          '#ef4444',
          '#3b82f6',
          '#a855f7',
        ],
        danger: '#ef4444',
        metrics: [
          '#18181b',
          '#22c55e',
          '#f97316',
          '#ef4444',
          '#3b82f6',
          '#a855f7',
        ],
        primary,
        secondary: '#525252',
        stroke: paper,
        success: '#22c55e',
        warning: '#f97316',
      },
    },
    chrome,
  );
}

function enrichBootstrapPack(base: SkinPack): SkinPack {
  const id = 'bootstrap';
  const primary = '#337ab7';
  const shell = '#f8f9fa';
  const paper = '#ffffff';
  const ink = '#212529';
  const root = `html[data-skin='${id}']`;
  const light = `${root}:not(.dark)`;

  const chrome = `
/* —— Bootstrap (official gradient buttons) —— */
${light} .ant-btn-primary,
${light} .ant-btn-variant-solid {
  color: #fff !important;
  border-color: ${primary} !important;
  background-image: linear-gradient(to bottom, #5dade2, ${primary}) !important;
  background-color: ${primary} !important;
  text-shadow: 0 -1px 0 rgba(0, 0, 0, 0.2) !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.15), 0 1px 1px rgba(0, 0, 0, 0.075) !important;
}
${light} .ant-btn-primary:hover,
${light} .ant-btn-variant-solid:hover {
  background-image: linear-gradient(to bottom, #4a9fd4, #2e6da4) !important;
}
${light} .ant-btn-default,
${light} .ant-btn-variant-outlined {
  color: ${ink} !important;
  background: ${paper} !important;
  border: 1px solid #ccc !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.15), 0 1px 1px rgba(0, 0, 0, 0.075) !important;
}
${light} .ant-card {
  border: 1px solid #ddd !important;
  border-radius: 4px !important;
  box-shadow: 0 1px 1px rgba(0, 0, 0, 0.05) !important;
}
${light} .ant-checkbox-inner,
${light} .ant-radio-inner {
  border-color: #666 !important;
}
`;

  return withChrome(
    {
      ...base,
      id,
      label: base.label || 'Bootstrap',
      antd: {
        ...base.antd,
        token: {
          ...base.antd?.token,
          borderRadius: 4,
          borderRadiusLG: 6,
          colorPrimary: primary,
          colorInfo: '#3a87ad',
          colorBgLayout: shell,
          colorBgContainer: paper,
          colorTextBase: ink,
        },
        components: {
          ...base.antd?.components,
          Layout: {
            bodyBg: shell,
            footerBg: shell,
            headerBg: paper,
            headerColor: ink,
            siderBg: paper,
            triggerBg: '#e9ecef',
            triggerColor: ink,
          },
          Notification: {
            colorSuccessBg: '#dff0d8',
            colorErrorBg: '#f2dede',
            colorInfoBg: '#d9edf7',
            colorWarningBg: '#fcf8e3',
          },
          Progress: {
            circleTextColor: ink,
            defaultColor: primary,
            remainingColor: '#f5f5f5',
          },
          Checkbox: {
            colorBorder: '#666',
            borderRadiusSM: 2,
          },
          Radio: {
            colorBorder: '#666',
          },
        },
      },
      dashboard: {
        chartPalette: [
          '#337ab7',
          '#5cb85c',
          '#f0ad4e',
          '#d9534f',
          '#5bc0de',
          '#777777',
        ],
        danger: '#d9534f',
        metrics: [
          '#337ab7',
          '#5cb85c',
          '#f0ad4e',
          '#d9534f',
          '#5bc0de',
          '#777777',
        ],
        primary,
        secondary: '#3a87ad',
        stroke: paper,
        success: '#5cb85c',
        warning: '#f0ad4e',
      },
    },
    chrome,
  );
}

function enrichCartoonPack(base: SkinPack): SkinPack {
  const id = 'cartoon';
  const primary = '#225555';
  const shell = '#FAFAEE';
  const cream = '#F5E8C0';
  const paper = '#FBF0D4';
  const ink = '#51463B';
  const header = '#F6D878';
  const root = `html[data-skin='${id}']`;
  const light = `${root}:not(.dark)`;

  const chrome = `
/* —— Cartoon official Layout accents —— */
${light} .panda-layout-header,
${light} header,
${light} .bg-header {
  color: ${ink} !important;
  background-color: ${header} !important;
  border-block-end: 2px solid ${primary} !important;
}
${light} .panda-layout-sidebar,
${light} aside,
${light} .bg-sidebar {
  background-color: ${cream} !important;
  border-inline-end: 2px solid ${primary} !important;
}
${light} .ant-btn,
${light} .ant-card,
${light} .ant-modal-content,
${light} .ant-input,
${light} .ant-select-selector {
  box-shadow: none !important;
}
${light} .ant-card {
  background: #BBAA99 !important;
  border: 2px solid ${primary} !important;
}
`;

  return withChrome(
    {
      ...base,
      id,
      label: base.label || '卡通',
      antd: {
        ...base.antd,
        token: {
          ...base.antd?.token,
          colorPrimary: primary,
          colorInfo: '#9CD3D3',
          colorInfoBorder: primary,
          colorBorder: primary,
          colorBorderSecondary: '#88BBBB',
          lineWidth: 2,
          lineWidthBold: 2,
          borderRadius: 18,
          colorBgBase: shell,
          colorText: ink,
        },
        components: {
          ...base.antd?.components,
          Layout: {
            bodyBg: shell,
            footerBg: shell,
            headerBg: header,
            headerColor: ink,
            siderBg: cream,
            triggerBg: '#E8D29A',
            triggerColor: ink,
          },
          Card: {
            ...base.antd?.components?.Card,
            colorBgContainer: '#BBAA99',
          },
          Button: {
            primaryShadow: 'none',
            dangerShadow: 'none',
            defaultShadow: 'none',
          },
          Modal: { boxShadow: 'none' },
          Select: { optionSelectedBg: '#CBC4AF' },
          Notification: {
            colorSuccessBg: '#E0EECF',
            colorErrorBg: '#F3D0C8',
            colorInfoBg: '#D9EEEE',
            colorWarningBg: '#FFF1B8',
          },
          Progress: {
            circleTextColor: ink,
            defaultColor: primary,
            remainingColor: '#CBC4AF',
          },
        },
      },
      dashboard: {
        chartPalette: [
          '#225555',
          '#9CD3D3',
          '#DA8787',
          '#E8B84A',
          '#7A9E5A',
          '#BBAA99',
        ],
        danger: '#DA8787',
        metrics: [
          '#225555',
          '#9CD3D3',
          '#DA8787',
          '#E8B84A',
          '#7A9E5A',
          '#BBAA99',
        ],
        primary,
        secondary: '#9CD3D3',
        stroke: paper,
        success: '#7A9E5A',
        warning: '#E8B84A',
      },
    },
    chrome,
  );
}

function enrichIllustrationPack(base: SkinPack): SkinPack {
  const id = 'illustration';
  const primary = '#52C41A';
  const shell = '#FFF9F0';
  const paper = '#FFFFFF';
  const ink = '#2C2C2C';
  const sider = '#FFF0F6';
  const root = `html[data-skin='${id}']`;
  const light = `${root}:not(.dark)`;

  const chrome = `
/* —— Illustration thick ink outlines —— */
${light} .panda-layout-sidebar,
${light} aside,
${light} .bg-sidebar {
  background-color: ${sider} !important;
  border-inline-end: 3px solid ${ink} !important;
}
${light} .ant-btn,
${light} .ant-input,
${light} .ant-input-affix-wrapper,
${light} .ant-select-selector,
${light} .ant-picker,
${light} .ant-card,
${light} .ant-modal-content {
  border-width: 3px !important;
  border-color: ${ink} !important;
  box-shadow: none !important;
}
${light} .ant-btn-primary {
  border-color: ${ink} !important;
  background: ${primary} !important;
  color: ${ink} !important;
  font-weight: 600 !important;
}
${light} .bg-card {
  border: 3px solid ${ink} !important;
  background: ${paper} !important;
}
`;

  return withChrome(
    {
      ...base,
      id,
      label: base.label || '插画',
      antd: {
        ...base.antd,
        token: {
          ...base.antd?.token,
          colorPrimary: primary,
          colorSuccess: '#51CF66',
          colorWarning: '#FFD93D',
          colorError: '#FA5252',
          colorInfo: '#4DABF7',
          colorBorder: ink,
          colorBorderSecondary: ink,
          lineWidth: 3,
          lineWidthBold: 3,
          borderRadius: 12,
          borderRadiusLG: 16,
          borderRadiusSM: 8,
          controlHeight: 40,
          fontSize: 15,
          fontWeightStrong: 600,
          colorBgBase: shell,
          colorBgContainer: paper,
          colorText: ink,
        },
        components: {
          ...base.antd?.components,
          Layout: {
            bodyBg: shell,
            footerBg: shell,
            headerBg: paper,
            headerColor: ink,
            siderBg: sider,
            triggerBg: '#FFE7BA',
            triggerColor: ink,
          },
          Button: {
            primaryShadow: 'none',
            defaultShadow: 'none',
            dangerShadow: 'none',
            fontWeight: 600,
          },
          Progress: {
            circleTextColor: ink,
            defaultColor: primary,
            remainingColor: '#D9F7BE',
          },
        },
      },
      dashboard: {
        chartPalette: [
          '#52C41A',
          '#4DABF7',
          '#FFD93D',
          '#FA5252',
          '#51CF66',
          '#FF85C0',
        ],
        danger: '#FA5252',
        metrics: [
          '#52C41A',
          '#4DABF7',
          '#FFD93D',
          '#FA5252',
          '#51CF66',
          '#FF85C0',
        ],
        primary,
        secondary: '#4DABF7',
        stroke: paper,
        success: '#51CF66',
        warning: '#FFD93D',
      },
    },
    chrome,
  );
}

function enrichGlassPack(base: SkinPack): SkinPack {
  const id = 'glass';
  const primary = '#1677ff';
  const paper = '#eef5ff';
  const ink = '#0f1c33';
  const inkMuted = 'rgba(15, 28, 51, 0.62)';
  const root = `html[data-skin='${id}']`;
  const light = `${root}:not(.dark)`;
  const dark = `${root}.dark`;

  /* Official glassTheme glassBorder / glassBox, adapted for admin shell (no marketing bg). */
  const glassBorder = `
    border: 1px solid rgba(255, 255, 255, 0.55) !important;
    box-shadow:
      0 8px 24px rgba(85, 85, 85, 0.1),
      inset 0 0 5px 2px rgba(255, 255, 255, 0.35),
      inset 0 5px 2px rgba(255, 255, 255, 0.2) !important;
  `;
  const glassBlur = `
    backdrop-filter: blur(12px) saturate(1.25) !important;
    -webkit-backdrop-filter: blur(12px) saturate(1.25) !important;
  `;

  const chrome = `
/* —— Glass frosted chrome (official glassTheme soft-depth) —— */
${root} {
  --radius: 12px !important;
}

/* wallpaper — multi-layer gradient so frosted panels have depth to blur */
${light} body,
${light} #app {
  color: ${ink} !important;
  background:
    radial-gradient(1200px 640px at 8% -12%, rgba(22, 119, 255, 0.34), transparent 56%),
    radial-gradient(920px 520px at 92% 4%, rgba(114, 46, 209, 0.2), transparent 52%),
    radial-gradient(700px 420px at 50% 110%, rgba(22, 119, 255, 0.14), transparent 60%),
    linear-gradient(165deg, #b9d4ff 0%, #e6f0ff 42%, #d2e5ff 100%) !important;
}

/* main canvas translucent so wallpaper shows — never hit popup/drawer shells */
${light} main,
${light} #__panda_main_content,
${light} .panda-layout-content,
${light} main.bg-background,
${light} main .bg-background-deep,
${light} #__panda_main_content.bg-background,
${light} #__panda_main_content .bg-background-deep {
  background-color: transparent !important;
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
}

/* distinct frosted chrome layers: sider / header / tabbar */
${light} .panda-layout-sidebar,
${light} aside,
${light} aside.light,
${light} .bg-sidebar {
  color: ${ink} !important;
  background-color: rgba(255, 255, 255, 0.22) !important;
  background: color-mix(in srgb, #ffffff 22%, transparent) !important;
  ${glassBlur}
  border-inline-end: 1px solid rgba(255, 255, 255, 0.45) !important;
  box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.2) !important;
}
${light} .panda-layout-header,
${light} header,
${light} header.light,
${light} .bg-header {
  color: ${ink} !important;
  background-color: rgba(255, 255, 255, 0.36) !important;
  background: color-mix(in srgb, #ffffff 36%, transparent) !important;
  ${glassBlur}
  border-block-end: 1px solid rgba(255, 255, 255, 0.5) !important;
  box-shadow:
    0 4px 16px rgba(85, 85, 85, 0.06),
    inset 0 -1px 0 rgba(255, 255, 255, 0.25) !important;
}
${light} .panda-layout-tabbar,
${light} [data-layout-tabbar],
${light} .bg-tabbar {
  background: color-mix(in srgb, #ffffff 28%, transparent) !important;
  ${glassBlur}
  border-color: rgba(255, 255, 255, 0.4) !important;
}

/* menu on glass sider */
${light} .panda-menu,
${light} ul.panda-menu {
  --menu-background-color: transparent;
  --menu-item-background-color: transparent;
  --menu-submenu-background-color: transparent;
  background: transparent !important;
  color: ${ink} !important;
}
${light} .panda-menu .panda-menu-item,
${light} .panda-menu .panda-sub-menu-content {
  color: rgba(15, 28, 51, 0.82) !important;
}
${light} .panda-menu .panda-menu-item:hover,
${light} .panda-menu .panda-sub-menu-content:hover {
  color: ${ink} !important;
  background: rgba(255, 255, 255, 0.28) !important;
}
${light} .panda-menu .panda-menu-item.is-active,
${light} .panda-menu .panda-menu-item[data-active='true'],
${light} .panda-menu .panda-sub-menu-content.is-active {
  color: ${ink} !important;
  background: rgba(255, 255, 255, 0.4) !important;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.35);
}

/* cards / surface panels — frosted but not overlay-critical */
${light} .bg-card,
${light} .border.bg-card,
${light} .ant-card,
${light} .ant-card-body,
${light} .ant-card-head,
${light} .ant-pro-card,
${light} .ant-popover-inner,
${light} .ant-notification-notice {
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 46%, transparent) !important;
  ${glassBlur}
  ${glassBorder}
  border-radius: 12px !important;
}
${light} .ant-card-head {
  background: color-mix(in srgb, #ffffff 30%, transparent) !important;
  border-bottom: 1px solid rgba(255, 255, 255, 0.4) !important;
  box-shadow: none !important;
}
${light} .ant-card-head-title,
${light} .ant-card-extra {
  color: ${ink} !important;
}

/*
 * Drawer / Modal — official modal uses glassBox + backdropFilter:none.
 * Admin drawers sit over dense grids; keep a frosted look but ~92% fill so
 * list/search fields NEVER bleed through labels (was 46% → unreadable overlap).
 */
${light} .ant-drawer .ant-drawer-content,
${light} .ant-drawer-content-wrapper > .ant-drawer-content,
${light} .ant-drawer-content,
${light} .ant-modal-content {
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 94%, transparent) !important;
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
  border: 1px solid rgba(255, 255, 255, 0.7) !important;
  border-radius: 12px 0 0 12px !important;
  box-shadow:
    0 16px 48px rgba(15, 28, 51, 0.18),
    inset 0 0 5px 2px rgba(255, 255, 255, 0.45),
    inset 0 5px 2px rgba(255, 255, 255, 0.2) !important;
  isolation: isolate;
}
${light} .ant-modal-content {
  border-radius: 12px !important;
}
/* children inherit solid panel — no second translucent layer */
${light} .ant-drawer-header,
${light} .ant-drawer-body,
${light} .ant-drawer-footer,
${light} .ant-modal-header,
${light} .ant-modal-body,
${light} .ant-modal-footer {
  color: ${ink} !important;
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: none !important;
  border-color: rgba(15, 28, 51, 0.08) !important;
}
${light} .ant-drawer-header,
${light} .ant-modal-header {
  border-bottom: 1px solid rgba(15, 28, 51, 0.08) !important;
}
${light} .ant-drawer-footer,
${light} .ant-modal-footer {
  border-top: 1px solid rgba(15, 28, 51, 0.08) !important;
  background: color-mix(in srgb, #ffffff 60%, transparent) !important;
}
${light} .ant-drawer-title,
${light} .ant-modal-title,
${light} .ant-drawer-close,
${light} .ant-modal-close {
  color: ${ink} !important;
}
${light} .ant-drawer-mask,
${light} .ant-modal-mask {
  background: rgba(15, 28, 51, 0.32) !important;
  backdrop-filter: blur(3px) !important;
  -webkit-backdrop-filter: blur(3px) !important;
}

/*
 * Panda Sheet/Drawer (reka-ui): role=dialog + z-popup + bg-background.
 * Global .bg-background was transparent for glass wallpaper → empty drawer shell.
 */
${light} [role='dialog'].z-popup,
${light} [role='dialog'].bg-background,
${light} .z-popup.bg-background[role='dialog'],
${light} .z-popup[role='dialog'] {
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 94%, transparent) !important;
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
  border-color: rgba(255, 255, 255, 0.55) !important;
  box-shadow:
    0 16px 48px rgba(15, 28, 51, 0.18),
    inset 0 0 5px 2px rgba(255, 255, 255, 0.4) !important;
  isolation: isolate;
}
${light} [role='dialog'] > .border-b,
${light} [role='dialog'] > .border-t,
${light} [role='dialog'] > .relative.flex-1 {
  background: transparent !important;
  backdrop-filter: none !important;
}
${light} .z-popup.bg-overlay,
${light} .bg-overlay.z-popup {
  background: rgba(15, 28, 51, 0.32) !important;
  backdrop-filter: blur(3px) !important;
  -webkit-backdrop-filter: blur(3px) !important;
}
${light} [role='dialog'] .ant-input,
${light} [role='dialog'] .ant-input-affix-wrapper,
${light} [role='dialog'] .ant-input-number,
${light} [role='dialog'] .ant-select-selector,
${light} [role='dialog'] .ant-picker,
${light} [role='dialog'] .w-e-text-container,
${light} [role='dialog'] .w-e-toolbar {
  background: color-mix(in srgb, #ffffff 90%, transparent) !important;
  border-color: rgba(15, 28, 51, 0.14) !important;
}
/* rich editor / form surfaces inside overlay stay opaque white-glass */
${light} .ant-drawer-body .ant-input,
${light} .ant-drawer-body .ant-input-affix-wrapper,
${light} .ant-drawer-body .ant-input-number,
${light} .ant-drawer-body .ant-select-selector,
${light} .ant-drawer-body .ant-picker,
${light} .ant-modal-body .ant-input,
${light} .ant-modal-body .ant-input-affix-wrapper,
${light} .ant-modal-body .ant-input-number,
${light} .ant-modal-body .ant-select-selector,
${light} .ant-modal-body .ant-picker,
${light} .ant-drawer-body .w-e-text-container,
${light} .ant-drawer-body .w-e-toolbar,
${light} .ant-drawer-body [class*='editor'],
${light} .ant-drawer-body .ProseMirror,
${light} .ant-drawer-body .tiptap {
  background: color-mix(in srgb, #ffffff 88%, transparent) !important;
  border-color: rgba(15, 28, 51, 0.14) !important;
}
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 52%, transparent) !important;
  ${glassBlur}
  border: 1px solid rgba(255, 255, 255, 0.62) !important;
  border-radius: 12px !important;
  box-shadow:
    0 8px 24px rgba(85, 85, 85, 0.1),
    inset 0 0 5px 2px rgba(255, 255, 255, 0.35),
    inset 0 5px 2px rgba(255, 255, 255, 0.2) !important;
}

/* table shell — body must stay mostly opaque; fixed 操作 column sits over scroll body */
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 70%, transparent) !important;
  backdrop-filter: blur(10px) saturate(1.1) !important;
  -webkit-backdrop-filter: blur(10px) saturate(1.1) !important;
  border-radius: 12px;
}
  color: ${ink} !important;
  background: rgba(255, 255, 255, 0.78) !important;
  backdrop-filter: blur(10px) !important;
  -webkit-backdrop-filter: blur(10px) !important;
}
  color: ${ink} !important;
  background-color: rgba(255, 255, 255, 0.82) !important;
}
  background-color: rgba(232, 242, 255, 0.92) !important;
}
/* fixed left/right (操作) MUST be opaque or scroll-body titles bleed through buttons */
  background: color-mix(in srgb, #ffffff 94%, transparent) !important;
  backdrop-filter: blur(12px) !important;
  -webkit-backdrop-filter: blur(12px) !important;
}
  background: color-mix(in srgb, #ffffff 96%, transparent) !important;
  background-color: rgba(255, 255, 255, 0.96) !important;
}
  background: rgba(232, 242, 255, 0.98) !important;
  background-color: rgba(232, 242, 255, 0.98) !important;
}
/* action links/buttons: clear glyph, no glass wash over neighbour text */
  position: relative;
  z-index: 1;
  isolation: isolate;
  text-shadow: none !important;
  background: transparent !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
}
  border-color: rgba(15, 28, 51, 0.1) !important;
}

/* form labels — readable ink, not washed blue-on-blue */
${light} .ant-form-item-label > label,
${light} .ant-form-item-label > label > span,
${light} .ant-form-item-label > label .ant-form-item-optional {
  color: ${ink} !important;
  text-shadow: 0 1px rgba(255, 255, 255, 0.35);
}
${light} .ant-form-item-extra,
${light} .ant-form-item-explain,
${light} .text-muted-foreground {
  color: ${inkMuted} !important;
}

/* controls — higher fill + real border so fields aren't invisible on light blue */
${light} .ant-input,
${light} .ant-input-affix-wrapper,
${light} .ant-input-number,
${light} .ant-input-number-affix-wrapper,
${light} .ant-input-outlined,
${light} .ant-select-selector,
${light} .ant-select-outlined .ant-select-selector,
${light} .ant-picker,
${light} .ant-picker-outlined,
${light} .ant-cascader-picker,
${light} .ant-mentions,
${light} .ant-mentions-outlined,
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 58%, transparent) !important;
  border: 1px solid rgba(15, 28, 51, 0.14) !important;
  border-radius: 12px !important;
  box-shadow:
    inset 0 0 4px 1px rgba(255, 255, 255, 0.35),
    0 1px 2px rgba(85, 85, 85, 0.04) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
}
${light} .ant-input::placeholder,
${light} .ant-input-number-input::placeholder,
${light} .ant-select-selection-placeholder {
  color: rgba(15, 28, 51, 0.4) !important;
}
${light} .ant-input:hover,
${light} .ant-input-affix-wrapper:not(.ant-input-affix-wrapper-disabled):hover,
${light} .ant-input-number:hover,
${light} .ant-select:not(.ant-select-disabled):hover .ant-select-selector,
${light} .ant-picker:hover {
  border-color: rgba(22, 119, 255, 0.45) !important;
  background: color-mix(in srgb, #ffffff 68%, transparent) !important;
}
${light} .ant-input:focus,
${light} .ant-input-focused,
${light} .ant-input-affix-wrapper-focused,
${light} .ant-input-number-focused,
${light} .ant-select-focused .ant-select-selector,
${light} .ant-picker-focused {
  border-color: ${primary} !important;
  background: color-mix(in srgb, #ffffff 78%, transparent) !important;
  box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.16) !important;
}
${light} .ant-input-affix-wrapper .ant-input,
${light} .ant-input-number-input {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

/* dropdown / select popup glass */
${light} .ant-select-dropdown,
${light} .ant-cascader-dropdown,
${light} .ant-dropdown .ant-dropdown-menu,
${light} .ant-picker-dropdown .ant-picker-panel-container,
${light} .ant-tooltip-inner {
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 55%, transparent) !important;
  ${glassBlur}
  border: 1px solid rgba(255, 255, 255, 0.55) !important;
  box-shadow:
    0 8px 24px rgba(85, 85, 85, 0.12),
    inset 0 0 5px 2px rgba(255, 255, 255, 0.3) !important;
  border-radius: 12px !important;
}
${light} .ant-select-item,
${light} .ant-dropdown-menu-item {
  color: ${ink} !important;
  border-radius: 8px;
}
${light} .ant-select-item-option-active:not(.ant-select-item-option-disabled),
${light} .ant-dropdown-menu-item:hover {
  background: rgba(255, 255, 255, 0.45) !important;
}
${light} .ant-select-item-option-selected:not(.ant-select-item-option-disabled) {
  color: ${ink} !important;
  font-weight: 600;
  background: rgba(22, 119, 255, 0.14) !important;
}

/* buttons — primary solid brand; default transparent glass (official) */
${light} .ant-btn-default,
${light} .ant-btn-dashed,
${light} .ant-btn-variant-outlined,
${light} .ant-btn-variant-dashed {
  color: ${ink} !important;
  background: transparent !important;
  border: 1px solid rgba(255, 255, 255, 0.45) !important;
  box-shadow:
    0 4px 12px rgba(85, 85, 85, 0.06),
    inset 0 0 4px 1px rgba(255, 255, 255, 0.28) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
}
${light} .ant-btn-default:hover,
${light} .ant-btn-variant-outlined:not(.ant-btn-primary):hover {
  color: ${ink} !important;
  background: rgba(255, 255, 255, 0.28) !important;
  border-color: rgba(255, 255, 255, 0.55) !important;
}
${light} .ant-btn-primary,
${light} .ant-btn-variant-solid {
  color: #ffffff !important;
  background: ${primary} !important;
  border-color: ${primary} !important;
  box-shadow: none !important;
  text-shadow: none !important;
}
${light} .ant-btn-primary:hover,
${light} .ant-btn-variant-solid:hover {
  color: #ffffff !important;
  background: #4096ff !important;
  border-color: #4096ff !important;
}
${light} .ant-btn-dangerous.ant-btn-default,
${light} .ant-btn-color-dangerous.ant-btn-variant-outlined {
  color: #ff7875 !important;
  background: rgba(255, 120, 117, 0.1) !important;
  border-color: rgba(255, 120, 117, 0.28) !important;
}

/* descriptions / monitor panels */
${light} .ant-descriptions,
${light} .ant-descriptions-view,
${light} .ant-descriptions-row > th,
${light} .ant-descriptions-row > td,
${light} .ant-descriptions-item-label,
${light} .ant-descriptions-item-content {
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 40%, transparent) !important;
  border-color: rgba(255, 255, 255, 0.4) !important;
}
${light} .ant-descriptions-bordered .ant-descriptions-item-label {
  background: color-mix(in srgb, #ffffff 28%, transparent) !important;
  color: ${inkMuted} !important;
}
${light} .ant-table,
${light} .ant-table-wrapper .ant-table,
${light} .ant-table-container {
  color: ${ink} !important;
  background: color-mix(in srgb, #ffffff 30%, transparent) !important;
  ${glassBlur}
  border-radius: 12px !important;
}
${light} .ant-table-thead > tr > th {
  color: ${ink} !important;
  background: rgba(255, 255, 255, 0.48) !important;
  border-bottom-color: rgba(15, 28, 51, 0.1) !important;
}
${light} .ant-table-tbody > tr > td {
  background: transparent !important;
  border-bottom-color: rgba(15, 28, 51, 0.08) !important;
}
${light} .ant-table-tbody > tr.ant-table-row:hover > td {
  background: rgba(22, 119, 255, 0.08) !important;
}

/* tags / progress / statistic */
${light} .ant-tag {
  background: rgba(255, 255, 255, 0.35) !important;
  border-color: rgba(255, 255, 255, 0.45) !important;
}
${light} .ant-statistic-title {
  color: ${inkMuted} !important;
}
${light} .ant-statistic-content,
${light} .ant-progress .ant-progress-text {
  color: ${ink} !important;
}

/* segmented / switch accents */
${light} .ant-segmented {
  background: rgba(255, 255, 255, 0.2) !important;
  box-shadow: inset 0 0 4px rgba(255, 255, 255, 0.25);
}
${light} .ant-segmented-item-selected,
${light} .ant-segmented-thumb {
  background: color-mix(in srgb, #ffffff 55%, transparent) !important;
  ${glassBlur}
  box-shadow: inset 0 0 4px rgba(255, 255, 255, 0.3) !important;
}

/* —— Dark glass —— */
${dark} body,
${dark} #app {
  color: rgba(255, 255, 255, 0.88) !important;
  background:
    radial-gradient(1000px 560px at 10% -10%, rgba(22, 119, 255, 0.28), transparent 55%),
    radial-gradient(800px 480px at 90% 0%, rgba(114, 46, 209, 0.22), transparent 50%),
    linear-gradient(165deg, #0a1224 0%, #101c33 50%, #0d1730 100%) !important;
}
${dark} main,
${dark} #__panda_main_content,
${dark} .panda-layout-content,
${dark} main.bg-background,
${dark} #__panda_main_content.bg-background {
  background: transparent !important;
}
${dark} .panda-layout-sidebar,
${dark} aside,
${dark} .bg-sidebar {
  color: rgba(255, 255, 255, 0.88) !important;
  background: rgba(15, 28, 51, 0.55) !important;
  ${glassBlur}
  border-inline-end: 1px solid rgba(255, 255, 255, 0.1) !important;
}
${dark} .panda-layout-header,
${dark} header,
${dark} .bg-header {
  color: rgba(255, 255, 255, 0.88) !important;
  background: rgba(15, 28, 51, 0.62) !important;
  ${glassBlur}
  border-block-end: 1px solid rgba(255, 255, 255, 0.1) !important;
}
${dark} .bg-card,
${dark} .ant-card,
${dark} .ant-card-body,
${dark} .ant-card-head,
  color: rgba(255, 255, 255, 0.88) !important;
  background: rgba(15, 28, 51, 0.55) !important;
  ${glassBlur}
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  border-radius: 12px !important;
  box-shadow:
    0 8px 24px rgba(0, 0, 0, 0.35),
    inset 0 0 5px 2px rgba(255, 255, 255, 0.06) !important;
}
/* Dark drawer/modal — high fill so grid does not bleed through */
${dark} .ant-drawer .ant-drawer-content,
${dark} .ant-drawer-content-wrapper > .ant-drawer-content,
${dark} .ant-drawer-content,
${dark} .ant-modal-content {
  color: rgba(255, 255, 255, 0.9) !important;
  background: rgba(12, 22, 40, 0.94) !important;
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
  border-radius: 12px 0 0 12px !important;
  box-shadow:
    0 16px 48px rgba(0, 0, 0, 0.45),
    inset 0 0 5px 2px rgba(255, 255, 255, 0.05) !important;
  isolation: isolate;
}
${dark} .ant-modal-content {
  border-radius: 12px !important;
}
${dark} .ant-drawer-header,
${dark} .ant-drawer-body,
${dark} .ant-drawer-footer,
${dark} .ant-modal-header,
${dark} .ant-modal-body,
${dark} .ant-modal-footer {
  color: rgba(255, 255, 255, 0.9) !important;
  background: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: none !important;
  border-color: rgba(255, 255, 255, 0.1) !important;
}
${dark} .ant-drawer-header,
${dark} .ant-modal-header {
  border-bottom: 1px solid rgba(255, 255, 255, 0.1) !important;
}
${dark} .ant-drawer-footer,
${dark} .ant-modal-footer {
  border-top: 1px solid rgba(255, 255, 255, 0.1) !important;
  background: rgba(12, 22, 40, 0.55) !important;
}
${dark} .ant-drawer-title,
${dark} .ant-modal-title,
${dark} .ant-drawer-close,
${dark} .ant-modal-close {
  color: rgba(255, 255, 255, 0.9) !important;
}
${dark} .ant-drawer-mask,
${dark} .ant-modal-mask {
  background: rgba(0, 0, 0, 0.45) !important;
  backdrop-filter: blur(3px) !important;
  -webkit-backdrop-filter: blur(3px) !important;
}
${dark} [role='dialog'].z-popup,
${dark} [role='dialog'].bg-background,
${dark} .z-popup.bg-background[role='dialog'],
${dark} .z-popup[role='dialog'] {
  color: rgba(255, 255, 255, 0.9) !important;
  background: rgba(12, 22, 40, 0.94) !important;
  backdrop-filter: blur(18px) saturate(1.15) !important;
  -webkit-backdrop-filter: blur(18px) saturate(1.15) !important;
  border-color: rgba(255, 255, 255, 0.12) !important;
  box-shadow:
    0 16px 48px rgba(0, 0, 0, 0.45),
    inset 0 0 5px 2px rgba(255, 255, 255, 0.05) !important;
  isolation: isolate;
}
${dark} [role='dialog'] > .border-b,
${dark} [role='dialog'] > .border-t,
${dark} [role='dialog'] > .relative.flex-1 {
  background: transparent !important;
  backdrop-filter: none !important;
}
${dark} .z-popup.bg-overlay,
${dark} .bg-overlay.z-popup {
  background: rgba(0, 0, 0, 0.45) !important;
  backdrop-filter: blur(3px) !important;
  -webkit-backdrop-filter: blur(3px) !important;
}
${dark} [role='dialog'] .ant-input,
${dark} [role='dialog'] .ant-input-affix-wrapper,
${dark} [role='dialog'] .ant-input-number,
${dark} [role='dialog'] .ant-select-selector,
${dark} [role='dialog'] .ant-picker {
  color: rgba(255, 255, 255, 0.9) !important;
  background: rgba(255, 255, 255, 0.08) !important;
  border-color: rgba(255, 255, 255, 0.16) !important;
}
${dark} .ant-drawer-body .ant-input,
${dark} .ant-drawer-body .ant-input-affix-wrapper,
${dark} .ant-drawer-body .ant-input-number,
${dark} .ant-drawer-body .ant-select-selector,
${dark} .ant-drawer-body .ant-picker,
${dark} .ant-modal-body .ant-input,
${dark} .ant-modal-body .ant-input-affix-wrapper,
${dark} .ant-modal-body .ant-input-number,
${dark} .ant-modal-body .ant-select-selector,
${dark} .ant-modal-body .ant-picker {
  color: rgba(255, 255, 255, 0.9) !important;
  background: rgba(255, 255, 255, 0.08) !important;
  border-color: rgba(255, 255, 255, 0.16) !important;
}
${dark} .ant-form-item-label > label,
${dark} .ant-form-item-label > label > span {
  color: rgba(255, 255, 255, 0.85) !important;
}
${dark} .ant-input,
${dark} .ant-input-affix-wrapper,
${dark} .ant-input-number,
${dark} .ant-select-selector,
${dark} .ant-picker {
  color: rgba(255, 255, 255, 0.88) !important;
  background: rgba(255, 255, 255, 0.08) !important;
  border: 1px solid rgba(255, 255, 255, 0.16) !important;
  border-radius: 12px !important;
  box-shadow: inset 0 0 4px rgba(255, 255, 255, 0.04) !important;
}
${dark} .ant-input::placeholder,
${dark} .ant-select-selection-placeholder {
  color: rgba(255, 255, 255, 0.35) !important;
}
${dark} .ant-btn-default,
${dark} .ant-btn-variant-outlined {
  color: rgba(255, 255, 255, 0.88) !important;
  background: rgba(255, 255, 255, 0.06) !important;
  border: 1px solid rgba(255, 255, 255, 0.14) !important;
}
${dark} .ant-btn-primary {
  color: #fff !important;
  background: ${primary} !important;
  border-color: ${primary} !important;
  box-shadow: none !important;
}
  color: rgba(255, 255, 255, 0.88) !important;
  background: rgba(12, 22, 40, 0.82) !important;
  backdrop-filter: blur(10px) !important;
  -webkit-backdrop-filter: blur(10px) !important;
}
  background-color: rgba(15, 28, 51, 0.9) !important;
}
  background: rgba(12, 22, 40, 0.96) !important;
  background-color: rgba(12, 22, 40, 0.96) !important;
}
  position: relative;
  z-index: 1;
  isolation: isolate;
  text-shadow: none !important;
  backdrop-filter: none !important;
  box-shadow: none !important;
}
${dark} .panda-menu .panda-menu-item,
${dark} .panda-menu .panda-sub-menu-content {
  color: rgba(255, 255, 255, 0.78) !important;
}
${dark} .panda-menu .panda-menu-item:hover,
${dark} .panda-menu .panda-sub-menu-content:hover {
  background: rgba(255, 255, 255, 0.08) !important;
}
${dark} .panda-menu .panda-menu-item.is-active,
${dark} .panda-menu .panda-menu-item[data-active='true'] {
  color: #fff !important;
  background: rgba(22, 119, 255, 0.22) !important;
}
${dark} .ant-select-dropdown,
${dark} .ant-dropdown .ant-dropdown-menu,
${dark} .ant-picker-dropdown .ant-picker-panel-container {
  color: rgba(255, 255, 255, 0.88) !important;
  background: rgba(15, 28, 51, 0.72) !important;
  ${glassBlur}
  border: 1px solid rgba(255, 255, 255, 0.12) !important;
}
`;

  return withChrome(
    {
      ...base,
      id,
      label: base.label || '玻璃',
      antd: {
        ...base.antd,
        token: {
          ...base.antd?.token,
          borderRadius: 12,
          borderRadiusLG: 12,
          borderRadiusSM: 12,
          borderRadiusXS: 12,
          colorPrimary: primary,
          colorInfo: primary,
          colorError: '#ff7875',
          colorBgBase: '#dce9ff',
          colorBgContainer: paper,
          colorTextBase: ink,
          colorBorder: '#a8c5f0',
          motionDurationSlow: '0.2s',
          motionDurationMid: '0.1s',
          motionDurationFast: '0.05s',
        },
        components: {
          ...base.antd?.components,
          Layout: {
            bodyBg: 'rgba(255, 255, 255, 0.12)',
            footerBg: 'rgba(255, 255, 255, 0.12)',
            headerBg: 'rgba(255, 255, 255, 0.32)',
            headerColor: 'rgba(0, 0, 0, 0.88)',
            siderBg: 'rgba(255, 255, 255, 0.18)',
            triggerBg: 'rgba(255, 255, 255, 0.28)',
            triggerColor: 'rgba(0, 0, 0, 0.88)',
          },
          Menu: {
            activeBarBorderWidth: 0,
            groupTitleColor: 'rgba(0, 0, 0, 0.55)',
            itemActiveBg: 'rgba(255, 255, 255, 0.24)',
            itemBg: 'transparent',
            itemColor: 'rgba(0, 0, 0, 0.78)',
            itemHoverBg: 'rgba(255, 255, 255, 0.28)',
            itemHoverColor: 'rgba(0, 0, 0, 0.88)',
            itemSelectedBg: 'rgba(255, 255, 255, 0.36)',
            itemSelectedColor: 'rgba(0, 0, 0, 0.88)',
            subMenuItemBg: 'transparent',
            subMenuItemSelectedColor: 'rgba(0, 0, 0, 0.88)',
          },
          Button: {
            primaryShadow: 'none',
            dangerShadow: 'none',
            defaultShadow: 'none',
            colorError: '#ff7875',
            colorErrorHover: '#ffa39e',
            colorErrorActive: '#ff4d4f',
            colorErrorBg: 'rgba(255, 120, 117, 0.1)',
            colorErrorBorder: 'rgba(255, 120, 117, 0.24)',
            defaultBg: 'rgba(255, 255, 255, 0.1)',
            defaultBorderColor: 'rgba(255, 255, 255, 0.1)',
            defaultHoverBg: 'rgba(255, 255, 255, 0.2)',
            defaultHoverBorderColor: 'rgba(255, 255, 255, 0.1)',
            defaultActiveBg: 'rgba(255, 255, 255, 0.1)',
            defaultActiveBorderColor: 'rgba(255, 255, 255, 0.18)',
          },
          Notification: {
            colorSuccessBg: 'rgba(183, 235, 143, 0.18)',
            colorErrorBg: 'rgba(255, 120, 117, 0.16)',
            colorInfoBg: 'rgba(145, 202, 255, 0.18)',
            colorWarningBg: 'rgba(255, 229, 143, 0.18)',
          },
          Progress: {
            circleTextColor: 'rgba(0, 0, 0, 0.88)',
            defaultColor: primary,
            remainingColor: 'rgba(255, 255, 255, 0.28)',
          },
          Input: {
            activeBorderColor: primary,
            hoverBorderColor: 'rgba(22, 119, 255, 0.45)',
            colorBgContainer: 'rgba(255, 255, 255, 0.55)',
          },
          Select: {
            optionSelectedBg: 'rgba(22, 119, 255, 0.14)',
            colorBgContainer: 'rgba(255, 255, 255, 0.55)',
          },
        },
      },
      dashboard: {
        chartPalette: [
          '#1677ff',
          '#69b1ff',
          '#9254de',
          '#36cfc9',
          '#ff7875',
          '#ffc53d',
        ],
        danger: '#ff4d4f',
        metrics: [
          '#1677ff',
          '#69b1ff',
          '#9254de',
          '#36cfc9',
          '#ff7875',
          '#ffc53d',
        ],
        primary,
        secondary: '#69b1ff',
        stroke: paper,
        success: '#52c41a',
        warning: '#faad14',
      },
    },
    chrome,
  );
}
function enrichLarkPack(base: SkinPack): SkinPack {
  const id = 'lark';
  const primary = '#00B96B';
  const shell = '#f7fbf8';
  const paper = '#ffffff';
  const ink = '#1f2329';

  return {
    ...base,
    id,
    label: base.label || '知识协作',
    antd: {
      ...base.antd,
      token: {
        ...base.antd?.token,
        colorPrimary: primary,
        borderRadius: 4,
      },
      components: {
        ...base.antd?.components,
        Layout: {
          bodyBg: shell,
          footerBg: shell,
          headerBg: paper,
          headerColor: ink,
          siderBg: paper,
          triggerBg: '#eff7f2',
          triggerColor: ink,
        },
        Progress: {
          circleTextColor: ink,
          defaultColor: primary,
          remainingColor: 'rgba(0, 185, 107, 0.12)',
        },
      },
    },
    dashboard: {
      chartPalette: [
        '#00B96B',
        '#36cfc9',
        '#1677ff',
        '#faad14',
        '#f54a45',
        '#722ed1',
      ],
      danger: '#f54a45',
      metrics: [
        '#00B96B',
        '#36cfc9',
        '#1677ff',
        '#faad14',
        '#f54a45',
        '#722ed1',
      ],
      primary,
      secondary: '#36cfc9',
      stroke: paper,
      success: primary,
      warning: '#ff8800',
    },
  };
}

export {
  enrichBootstrapPack,
  enrichCartoonPack,
  enrichGlassPack,
  enrichIllustrationPack,
  enrichLarkPack,
  enrichMuiPack,
  enrichShadcnPack,
};
