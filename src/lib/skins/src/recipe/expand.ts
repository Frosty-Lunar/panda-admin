import type { SkinArchetype, SkinRecipe, SkinRecipeSeed } from './types';

import { getArchetypePreset } from './archetypes';
import {
  adjustLightness,
  hexToHslCssVar,
  hexToHslPreference,
  mixHex,
  normalizeHex,
  withAlpha,
} from './color-utils';

interface ResolvedSeed {
  borderRadius: number;
  colorBgBase: string;
  colorBgContainer: string;
  colorBorder: string;
  colorError: string;
  colorInfo: string;
  colorPrimary: string;
  colorSuccess: string;
  colorTextBase: string;
  colorWarning: string;
  controlHeight: number;
  fontSize: number;
  lineWidth: number;
  /** Header / muted / table header surface */
  muted: string;
  /** Hover fill slightly lighter than paper */
  paperHover: string;
  secondary: string;
}

function resolveSeed(
  seed: SkinRecipeSeed,
  archetype: SkinArchetype,
  secondary?: string,
): ResolvedSeed {
  const preset = getArchetypePreset(archetype);
  const d = preset.seedDefaults;
  const primary = normalizeHex(seed.colorPrimary);
  const sec = normalizeHex(
    secondary || seed.colorInfo || mixHex(primary, '#FFFFFF', 0.45),
  );
  const shell = normalizeHex(seed.colorBgBase ?? d.colorBgBase);
  const paper = normalizeHex(seed.colorBgContainer ?? d.colorBgContainer);
  const ink = normalizeHex(seed.colorTextBase ?? d.colorTextBase);
  const border = normalizeHex(
    seed.colorBorder ??
      (preset.heavyChrome ? primary : mixHex(primary, ink, 0.35)),
  );

  return {
    borderRadius: seed.borderRadius ?? d.borderRadius,
    colorBgBase: shell,
    colorBgContainer: paper,
    colorBorder: border,
    colorError: normalizeHex(seed.colorError ?? d.colorError),
    colorInfo: sec,
    colorPrimary: primary,
    colorSuccess: normalizeHex(seed.colorSuccess ?? d.colorSuccess),
    colorTextBase: ink,
    colorWarning: normalizeHex(seed.colorWarning ?? d.colorWarning),
    controlHeight: seed.controlHeight ?? d.controlHeight,
    fontSize: seed.fontSize ?? d.fontSize,
    lineWidth: seed.lineWidth ?? d.lineWidth,
    muted: mixHex(shell, primary, 0.12),
    paperHover: mixHex(paper, '#FFFFFF', 0.35),
    secondary: sec,
  };
}

/** Expand seed into antd Design Token map (seed + derived map tokens). Soft-depth. */
function expandAntdTokens(
  resolved: ResolvedSeed,
  archetype: SkinArchetype,
): Record<string, number | string> {
  const preset = getArchetypePreset(archetype);
  const p = resolved.colorPrimary;
  const r = resolved.borderRadius;
  const shell = resolved.colorBgBase;
  const paper = resolved.colorBgContainer;
  const ink = resolved.colorTextBase;
  const border = resolved.colorBorder;

  const primaryBg = mixHex(p, paper, 0.88);
  const primaryBgHover = mixHex(p, paper, 0.8);
  const primaryHover = adjustLightness(p, 0.08);
  const primaryActive = adjustLightness(p, -0.08);

  const token: Record<string, number | string> = {
    borderRadius: r,
    borderRadiusLG: r,
    borderRadiusSM: preset.heavyChrome ? r : Math.max(4, Math.round(r * 0.75)),
    borderRadiusXS: Math.max(
      2,
      Math.round(r * (preset.heavyChrome ? 0.66 : 0.5)),
    ),
    colorBgBase: shell,
    colorBgContainer: paper,
    colorBgElevated: paper,
    colorBgLayout: shell,
    colorBorder: border,
    colorBorderSecondary: mixHex(border, shell, 0.45),
    colorError: resolved.colorError,
    colorInfo: resolved.colorInfo,
    colorInfoBorder: preset.heavyChrome
      ? border
      : mixHex(resolved.colorInfo, border, 0.5),
    colorPrimary: p,
    // 压住 primary 浅色阶，避免 Select focus 变成默认浅蓝（soft 经验）
    colorPrimaryBg: primaryBg,
    colorPrimaryBgHover: primaryBgHover,
    colorPrimaryBorder: p,
    colorPrimaryBorderHover: primaryHover,
    colorPrimaryHover: primaryHover,
    colorPrimaryActive: primaryActive,
    colorPrimaryText: p,
    colorText: ink,
    colorTextBase: ink,
    colorTextSecondary: mixHex(ink, shell, 0.35),
    colorTextPlaceholder: mixHex(ink, shell, 0.5),
    colorSuccess: resolved.colorSuccess,
    colorWarning: resolved.colorWarning,
    colorFillSecondary: withAlpha(p, 0.06),
    colorFillTertiary: withAlpha(p, 0.04),
    colorFillQuaternary: withAlpha(p, 0.03),
    controlItemBgActive: mixHex(p, paper, 0.72),
    controlItemBgActiveHover: mixHex(p, paper, 0.62),
    controlItemBgHover: withAlpha(p, 0.08),
    controlHeight: resolved.controlHeight,
    controlHeightLG: resolved.controlHeight + 4,
    controlHeightSM: Math.max(24, resolved.controlHeight - 8),
    fontSize: resolved.fontSize,
    lineWidth: resolved.lineWidth,
    lineWidthBold: Math.max(resolved.lineWidth, preset.heavyChrome ? 2 : 1),
  };

  if (preset.heavyChrome) {
    // 外 outline/光晕易被 FormItem overflow 裁成方角；卡通/粉彩统一描边反馈
    token.controlOutline = 'transparent';
    token.controlOutlineWidth = 0;
    token.boxShadow = 'none';
    token.boxShadowSecondary = 'none';
    token.boxShadowTertiary = 'none';
  }

  return token;
}

/**
 * Full component token map — mirrors soft.ts / ant-design cartoonTheme coverage.
 * heavyChrome gets soft-depth; enterprise gets lighter but still multi-component.
 */
function expandAntdComponents(
  resolved: ResolvedSeed,
  archetype: SkinArchetype,
): Record<string, Record<string, boolean | number | string>> {
  const preset = getArchetypePreset(archetype);
  const r = resolved.borderRadius;
  const p = resolved.colorPrimary;
  const shell = resolved.colorBgBase;
  const paper = resolved.colorBgContainer;
  const ink = resolved.colorTextBase;
  const border = resolved.colorBorder;
  const muted = resolved.muted;
  const paperHover = resolved.paperHover;
  const primaryActive = adjustLightness(p, -0.08);
  const rSm = Math.max(4, Math.round(r * 0.65));
  const heavy = preset.heavyChrome;

  const noShadow = {
    primaryShadow: 'none',
    defaultShadow: 'none',
    dangerShadow: 'none',
  };

  // Base for all archetypes
  const components: Record<
    string,
    Record<string, boolean | number | string>
  > = {
    Alert: {
      borderRadiusLG: r,
    },
    Button: {
      ...noShadow,
      borderRadius: r,
      borderRadiusLG: r,
      borderRadiusSM: rSm,
    },
    Card: {
      // SHELL 同色靠 border 分层（soft 经验：勿整卡铺浅 PAPER）
      colorBgContainer: heavy ? shell : paper,
      borderRadiusLG: r,
    },
    Input: {
      borderRadius: r,
      activeBorderColor: primaryActive,
      hoverBorderColor: p,
      colorBgContainer: paper,
      paddingBlock: heavy ? 6 : 4,
      paddingInline: heavy ? 14 : 11,
      ...(heavy
        ? {
            activeBg: paper,
            hoverBg: paperHover,
            activeShadow: 'none',
            errorActiveShadow: 'none',
            errorBorderColor: resolved.colorError,
            warningBorderColor: resolved.colorWarning,
          }
        : {}),
    },
    InputNumber: {
      borderRadius: r,
      activeBorderColor: primaryActive,
      hoverBorderColor: p,
      ...(heavy
        ? {
            activeShadow: 'none',
            handleBorderColor: mixHex(border, shell, 0.35),
          }
        : {}),
    },
    Layout: {
      bodyBg: shell,
      footerBg: shell,
      headerBg: shell,
      headerColor: ink,
      siderBg: shell,
      triggerBg: muted,
      triggerColor: ink,
    },
    Menu: {
      activeBarBorderWidth: 0,
      itemBg: 'transparent',
      itemHoverBg: withAlpha(p, 0.08),
      itemSelectedBg: withAlpha(p, 0.12),
      itemSelectedColor: p,
      subMenuItemBg: 'transparent',
      itemBorderRadius: rSm,
    },
    Modal: {
      borderRadiusLG: r,
      contentBg: paper,
      headerBg: paper,
      ...(heavy ? { boxShadow: 'none' } : {}),
    },
    Notification: {
      colorErrorBg: mixHex(resolved.colorError, paper, 0.75),
      colorInfoBg: mixHex(resolved.colorInfo, paper, 0.75),
      colorSuccessBg: mixHex(resolved.colorSuccess, paper, 0.75),
      colorWarningBg: mixHex(resolved.colorWarning, paper, 0.75),
    },
    Progress: {
      circleTextColor: ink,
      defaultColor: p,
      remainingColor: muted,
    },
    Select: {
      borderRadius: r,
      optionActiveBg: withAlpha(p, 0.08),
      optionSelectedBg: mixHex(p, paper, 0.72),
      selectorBg: paper,
      colorBgContainer: paper,
      hoverBorderColor: p,
      activeBorderColor: p,
      clearBg: paper,
      multipleItemBg: muted,
    },
    DatePicker: {
      borderRadius: r,
      cellActiveWithRangeBg: withAlpha(p, 0.12),
      cellHoverBg: withAlpha(p, 0.08),
      hoverBorderColor: p,
      activeBorderColor: p,
    },
    Checkbox: {
      borderRadiusSM: Math.max(4, Math.round(r * 0.35)),
      colorBgContainer: paper,
    },
    Radio: {
      colorBgContainer: paper,
    },
    Table: {
      borderRadius: r,
      headerBg: muted,
      headerColor: ink,
      rowHoverBg: withAlpha(p, 0.08),
    },
    Tag: {
      borderRadiusSM: rSm,
    },
    Tooltip: {
      borderRadius: Math.max(6, Math.round(r * 0.45)),
      colorBgSpotlight: ink,
    },
    Dropdown: {
      borderRadiusLG: r,
      colorBgElevated: paper,
      controlItemBgHover: withAlpha(p, 0.08),
      controlItemBgActive: mixHex(p, paper, 0.72),
    },
    Popover: {
      borderRadiusLG: r,
      colorBgElevated: paper,
    },
    TreeSelect: {
      borderRadius: r,
      nodeHoverBg: withAlpha(p, 0.08),
      nodeSelectedBg: mixHex(p, paper, 0.72),
    },
    Cascader: {
      borderRadius: r,
      optionSelectedBg: mixHex(p, paper, 0.72),
    },
    Pagination: {
      borderRadius: rSm,
      itemActiveBg: withAlpha(p, 0.12),
    },
    Drawer: {
      colorBgElevated: paper,
    },
    Tabs: {
      itemSelectedColor: p,
      itemHoverColor: adjustLightness(p, 0.08),
      inkBarColor: p,
    },
    Switch: {
      colorPrimary: p,
      colorPrimaryHover: adjustLightness(p, 0.08),
    },
    Slider: {
      trackBg: muted,
      trackHoverBg: mixHex(muted, p, 0.15),
      handleColor: p,
      handleActiveColor: primaryActive,
    },
    Segmented: {
      trackBg: muted,
      itemSelectedBg: paper,
      itemHoverBg: withAlpha(p, 0.08),
      borderRadius: r,
      borderRadiusSM: rSm,
    },
  };

  return components;
}

function expandCssVars(resolved: ResolvedSeed): Record<string, string> {
  const p = resolved.colorPrimary;
  const shell = resolved.colorBgBase;
  const paper = resolved.colorBgContainer;
  const muted = resolved.muted;
  const accent = mixHex(shell, p, 0.08);
  const ink = resolved.colorTextBase;
  const border = mixHex(resolved.colorBorder, shell, 0.2);

  /**
   * Light shell surfaces only.
   * Brand colors (primary/success/warning/destructive/ring) stay on preferences
   * + dark brand chrome — never pin them here, or dark toggle clears brand too.
   */
  return {
    '--background': hexToHslCssVar(shell),
    '--background-deep': hexToHslCssVar(shell),
    '--card': hexToHslCssVar(shell),
    '--card-foreground': hexToHslCssVar(ink),
    '--popover': hexToHslCssVar(paper),
    '--popover-foreground': hexToHslCssVar(ink),
    '--muted': hexToHslCssVar(muted),
    '--muted-foreground': hexToHslCssVar(mixHex(ink, shell, 0.35)),
    '--secondary': hexToHslCssVar(accent),
    '--secondary-foreground': hexToHslCssVar(ink),
    '--accent': hexToHslCssVar(accent),
    '--accent-dark': hexToHslCssVar(mixHex(accent, p, 0.12)),
    '--accent-darker': hexToHslCssVar(mixHex(accent, p, 0.2)),
    '--accent-lighter': hexToHslCssVar(mixHex(accent, paper, 0.35)),
    '--accent-hover': hexToHslCssVar(mixHex(accent, p, 0.08)),
    '--accent-foreground': hexToHslCssVar(ink), // menu is-light uses this for item text
    '--heavy': hexToHslCssVar(mixHex(muted, ink, 0.12)),
    '--heavy-foreground': hexToHslCssVar(ink),
    '--sidebar': hexToHslCssVar(shell),
    '--sidebar-deep': hexToHslCssVar(mixHex(shell, ink, 0.08)),
    '--menu': hexToHslCssVar(shell),
    '--header': hexToHslCssVar(shell),
    '--foreground': hexToHslCssVar(ink),
    '--border': hexToHslCssVar(border),
    '--input': hexToHslCssVar(border),
    '--input-background': hexToHslCssVar(paper),
    '--input-placeholder': hexToHslCssVar(mixHex(ink, shell, 0.5)),
    '--overlay': `${hexToHslCssVar(mixHex(ink, '#000000', 0.3))} / 35%`,
    '--overlay-content': `${hexToHslCssVar(paper)} / 70%`,
  };
}

function expandDashboard(resolved: ResolvedSeed) {
  const p = resolved.colorPrimary;
  const s = resolved.secondary;
  const palette = [
    p,
    s,
    resolved.colorWarning,
    mixHex(p, s, 0.5),
    resolved.colorSuccess,
    resolved.colorError,
  ];
  return {
    chartPalette: palette,
    danger: resolved.colorError,
    metrics: palette,
    primary: p,
    secondary: s,
    stroke: resolved.colorBgContainer,
    success: resolved.colorSuccess,
    warning: resolved.colorWarning,
  };
}

function expandPreferencesColors(resolved: ResolvedSeed) {
  return {
    colorPrimary: hexToHslPreference(resolved.colorPrimary),
    colorDestructive: hexToHslPreference(resolved.colorError),
    colorSuccess: hexToHslPreference(resolved.colorSuccess),
    colorWarning: hexToHslPreference(resolved.colorWarning),
  };
}

/** Resolve archetype from recipe (default enterprise). */
function resolveArchetype(recipe: SkinRecipe): SkinArchetype {
  return recipe.archetype ?? 'enterprise';
}

export {
  expandAntdComponents,
  expandAntdTokens,
  expandCssVars,
  expandDashboard,
  expandPreferencesColors,
  resolveArchetype,
  resolveSeed,
};
export type { ResolvedSeed };
