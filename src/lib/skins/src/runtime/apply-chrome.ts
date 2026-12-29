import type { SkinPack } from '../types';

const CHROME_STYLE_ATTR = 'data-skin-chrome';
let appliedVars = new Set<string>();

/**
 * Inject pack.chromeCss (soft-depth shell). Scoped selectors use :not(.dark)
 * so dark mode is not painted by light chrome rules.
 */
function injectSkinChromeCss(pack: SkinPack): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.querySelectorAll(`style[${CHROME_STYLE_ATTR}]`).forEach((el) => {
    el.remove();
  });
  if (!pack.chromeCss) {
    return;
  }
  const style = document.createElement('style');
  style.setAttribute(CHROME_STYLE_ATTR, pack.id);
  style.textContent = pack.chromeCss;
  document.head.append(style);
}

/**
 * Apply or clear light shell cssVars based on dark mode.
 *
 * Light packs pin shell colors via inline styles (high priority). In dark mode
 * those must be removed so framework `.dark` variables can take over — otherwise
 * content stays white while header goes dark (broken mixed theme).
 *
 * forceLight packs always keep light shell and strip `.dark`.
 */
function syncSkinShellVars(pack: SkinPack, isDark: boolean): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  const vars = pack.cssVars;
  for (const key of appliedVars) {
    if (!vars || !(key in vars)) root.style.removeProperty(key);
  }
  appliedVars = new Set(Object.keys(vars ?? {}));

  if (pack.forceLight) {
    root.classList.remove('dark');
    if (vars) {
      Object.entries(vars).forEach(([key, value]) => {
        root.style.setProperty(key, value);
      });
    }
    return;
  }

  if (!vars) {
    return;
  }

  if (isDark) {
    // Drop light shell pins; brand colors stay via preferences → update-css-variables
    Object.keys(vars).forEach((key) => {
      root.style.removeProperty(key);
    });
  } else {
    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  }
}

/**
 * Boot-time preferences pins that should NOT fight user dark/light toggle.
 * - forceLight → pin mode light (escape hatch only)
 * - otherwise → pin brand/radius only, leave mode to user/cache
 */
function skinPreferencePins(pack: SkinPack): Record<string, unknown> {
  const themePrefs = pack.preferences?.theme;
  const tabbarPrefs = pack.preferences?.tabbar;
  const pins: Record<string, unknown> = {};

  if (tabbarPrefs) {
    pins.tabbar = {
      height: tabbarPrefs.height,
      styleType: tabbarPrefs.styleType,
    };
  }

  if (themePrefs) {
    pins.theme = {
      ...(pack.forceLight ? { mode: 'light' as const } : {}),
      builtinType: themePrefs.builtinType,
      colorPrimary: themePrefs.colorPrimary,
      colorDestructive: themePrefs.colorDestructive,
      colorSuccess: themePrefs.colorSuccess,
      colorWarning: themePrefs.colorWarning,
      radius: themePrefs.radius,
      semiDarkHeader: themePrefs.semiDarkHeader ?? false,
      semiDarkSidebar: themePrefs.semiDarkSidebar ?? false,
      semiDarkSidebarSub: themePrefs.semiDarkSidebarSub ?? false,
    };
  }

  return pins;
}

export {
  CHROME_STYLE_ATTR,
  injectSkinChromeCss,
  skinPreferencePins,
  syncSkinShellVars,
};
