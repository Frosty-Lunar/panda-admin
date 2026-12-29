import type { Preferences } from '@panda-core/preferences';
import type { DeepPartial } from '@panda-core/typings';

/** Built-in skin ids; projects may pass any registered string. */
type BuiltinSkinId = 'enterprise' | 'soft';

type SkinId = BuiltinSkinId | (string & {});

/**
 * Antdv-next ThemeConfig fragment.
 * Kept loose so skins do not hard-depend on antdv-next package types.
 */
interface SkinAntdTheme {
  /** Component token overrides. */
  components?: Record<string, Record<string, boolean | number | string>>;
  /** Merged into ConfigProvider theme.token (after CSS-var bridge). */
  token?: Record<string, number | string>;
}

/**
 * Dashboard / chart hex tokens (G2 + overview accents).
 * Canvas charts cannot reliably resolve CSS vars — keep hex here.
 * Omit on a pack → resolveSkinDashboard falls back to enterprise defaults.
 */
interface SkinDashboard {
  /** Multi-series palette (pie / radar / generic). Prefer ≥6. */
  chartPalette?: string[];
  danger?: string;
  /** Overview KPI accent colors (length 6 for analytics). */
  metrics?: string[];
  primary?: string;
  secondary?: string;
  /** Pie/donut sector stroke (soft: paper cream, enterprise: white). */
  stroke?: string;
  success?: string;
  warning?: string;
}

/** How the pack was produced. `recipe` / `ai` packs come from SkinRecipe compiler. */
type SkinSource = 'ai' | 'builtin' | 'recipe';

interface SkinPack {
  /** Extra antd theme that CSS variables cannot express alone. */
  antd?: SkinAntdTheme;
  /**
   * Soft-level shell + component polish CSS, scoped by `html[data-skin='{id}']`.
   * Injected at boot (see src/main.ts). Covers layout chrome, form
   * controls, dropdowns — not just primary hue.
   */
  chromeCss?: string;
  /**
   * Shell CSS variables as HSL components (no `hsl()` wrapper), e.g. `180 43% 23%`.
   * Applied as inline style on `<html>` at boot.
   */
  cssVars?: Record<string, string>;
  /** Analytics / workspace chart + metric colors. */
  dashboard?: SkinDashboard;
  /** Short description for delivery notes. */
  description?: string;
  /**
   * @deprecated Prefer leaving false. When true, pins light mode (escape hatch only).
   * All shipped skins support dark mode via darkAlgorithm + dark brand chrome.
   */
  forceLight?: boolean;
  /** Unique id, matched by VITE_APP_SKIN. */
  id: SkinId;
  /** Human label for docs / future UI. */
  label: string;
  /**
   * Preferences defaults for this skin (layout / theme / density…).
   * Applied via defineOverridesPreferences — factory default only (MVP).
   */
  preferences: DeepPartial<Preferences>;
  /** Provenance for tooling / AI factory. */
  source?: SkinSource;
}

export type {
  BuiltinSkinId,
  SkinAntdTheme,
  SkinDashboard,
  SkinId,
  SkinPack,
  SkinSource,
};
