import type { ResolvedSkinDashboard } from '@panda/skins';

import { resolveSkinDashboard } from '@panda/skins';

import { getActiveSkin } from '#/active-skin';

/**
 * G2 / canvas chart colors for the active factory skin.
 *
 * Why hex here (not CSS vars):
 * - AntV G2 draws on canvas and cannot resolve `var(--primary)`.
 * - Hex MUST come from SkinPack.dashboard via resolveSkinDashboard —
 *   never litter #RRGGBB inside chart SFCs.
 *
 * Usage:
 *   const chart = getSkinChartColors();
 *   scale: { color: { range: chart.palette } }
 *   scale: { color: { range: chart.range('primary', 'success', 'danger') } }
 */
export type SkinChartColors = ResolvedSkinDashboard & {
  /** Indexed palette color */
  accent: (index: number) => string;
  /** Higher is better (hit rate / success rate) */
  healthLevel: (value: number, good?: number, ok?: number) => string;
  /** chartPalette alias */
  palette: string[];
  /**
   * Build a G2 `scale.color.range` from named tokens + palette indexes.
   * @example range('secondary', 'danger', 'warning')
   * @example range(0, 1, 2, 3) // palette slots
   */
  range: (
    ...keys: Array<
      'danger' | 'primary' | 'secondary' | 'success' | 'warning' | number
    >
  ) => string[];
  /** Higher is worse (CPU / disk usage) */
  usageLevel: (value: number, high?: number, mid?: number) => string;
};

function getSkinChartColors(): SkinChartColors {
  const dash = resolveSkinDashboard(getActiveSkin());
  const palette = [...dash.chartPalette];

  const named: Record<string, string> = {
    primary: dash.primary,
    secondary: dash.secondary,
    success: dash.success,
    warning: dash.warning,
    danger: dash.danger,
  };

  return {
    ...dash,
    palette,
    accent: (index: number) => palette[index % palette.length] ?? dash.primary,
    healthLevel: (value, good = 90, ok = 70) => {
      if (value > good) return dash.success;
      if (value >= ok) return dash.warning;
      return dash.danger;
    },
    range: (...keys) =>
      keys.map((key) => {
        if (typeof key === 'number') {
          return palette[key % palette.length] ?? dash.primary;
        }
        return named[key] ?? dash.primary;
      }),
    usageLevel: (value, high = 90, mid = 70) => {
      if (value >= high) return dash.danger;
      if (value >= mid) return dash.warning;
      return dash.success;
    },
  };
}

/** Snapshot helper — call getSkinChartColors() after skin preview for fresh palette. */
const skinChartColors = getSkinChartColors();

export { getSkinChartColors, skinChartColors };
