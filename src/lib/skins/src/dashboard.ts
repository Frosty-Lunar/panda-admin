import type { SkinDashboard, SkinPack } from './types';

type ResolvedSkinDashboard = Required<SkinDashboard>;

/**
 * Stock Panda / enterprise cold SaaS defaults
 * (matches previous analytics hardcodes so non-soft skins stay unchanged).
 */
const DEFAULT_DASHBOARD: ResolvedSkinDashboard = {
  chartPalette: [
    '#4f69fd',
    '#00d4ff',
    '#019680',
    '#f59e0b',
    '#a855f7',
    '#94a3b8',
  ],
  danger: '#f5222d',
  metrics: ['#0ea5e9', '#6366f1', '#f59e0b', '#14b8a6', '#019680', '#f5222d'],
  primary: '#4f69fd',
  secondary: '#00d4ff',
  stroke: '#ffffff',
  success: '#019680',
  warning: '#f59e0b',
};

function pickPalette(
  override: string[] | undefined,
  fallback: string[],
): string[] {
  return override && override.length > 0 ? [...override] : [...fallback];
}

/** Resolve dashboard tokens for a pack (omit → enterprise defaults). */
function resolveSkinDashboard(pack?: null | SkinPack): ResolvedSkinDashboard {
  const d = pack?.dashboard;
  return {
    chartPalette: pickPalette(d?.chartPalette, DEFAULT_DASHBOARD.chartPalette),
    danger: d?.danger ?? DEFAULT_DASHBOARD.danger,
    metrics: pickPalette(d?.metrics, DEFAULT_DASHBOARD.metrics),
    primary: d?.primary ?? DEFAULT_DASHBOARD.primary,
    secondary: d?.secondary ?? DEFAULT_DASHBOARD.secondary,
    stroke: d?.stroke ?? DEFAULT_DASHBOARD.stroke,
    success: d?.success ?? DEFAULT_DASHBOARD.success,
    warning: d?.warning ?? DEFAULT_DASHBOARD.warning,
  };
}

export { DEFAULT_DASHBOARD, resolveSkinDashboard };
export type { ResolvedSkinDashboard };
