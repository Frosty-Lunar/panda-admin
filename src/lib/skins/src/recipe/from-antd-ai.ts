import type { SkinArchetype, SkinRecipe, SkinRecipeSeed } from './types';

import { getArchetypePreset } from './archetypes';
import {
  harmonizeBrandHex,
  harmonizeSurfaceHex,
  normalizeHex,
  wantsNeonBrief,
} from './color-utils';
import { slugifyId } from './compile';
import { parseThemePrompt } from './prompt';

/**
 * Ant Design homepage 「AI 生成主题」 / ThemeEditor export shapes.
 * Accept loose JSON so paste-from-clipboard works without cleanup.
 */
interface AntdAiThemeExport {
  algorithm?: 'dark' | 'default' | string | string[];
  components?: Record<string, Record<string, unknown>>;
  token?: Record<string, number | string>;
}

interface RecipeFromAntdAiOptions {
  /** Force archetype; else inferred from algorithm + tokens + prompt */
  archetype?: SkinArchetype;
  id?: string;
  label?: string;
  /** Natural language style note, e.g. 赛博朋克 / 玻璃 / 医疗 */
  prompt?: string;
}

function isHexColor(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim())
  );
}

function pickHex(
  token: Record<string, number | string> | undefined,
  keys: string[],
  fallback?: string,
): string | undefined {
  if (!token) return fallback;
  for (const key of keys) {
    const v = token[key];
    if (isHexColor(v)) {
      try {
        return normalizeHex(v);
      } catch {
        return v.trim();
      }
    }
  }
  return fallback;
}

function pickNumber(
  token: Record<string, number | string> | undefined,
  keys: string[],
  fallback?: number,
): number | undefined {
  if (!token) return fallback;
  for (const key of keys) {
    const v = token[key];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() && !Number.isNaN(Number(v))) {
      return Number(v);
    }
  }
  return fallback;
}

function isDarkAlgorithm(algorithm: AntdAiThemeExport['algorithm']): boolean {
  if (!algorithm) return false;
  const list = Array.isArray(algorithm) ? algorithm : [algorithm];
  return list.some((item) => {
    const s = String(item).toLowerCase();
    return s.includes('dark');
  });
}

/**
 * Normalize clipboard JSON: raw theme, { theme }, { token }, or full ConfigProvider props.
 */
function normalizeAntdAiExport(input: unknown): AntdAiThemeExport {
  if (!input || typeof input !== 'object') {
    throw new Error('Ant Design AI theme JSON must be an object');
  }
  const root = input as Record<string, unknown>;

  if (root.token && typeof root.token === 'object') {
    return {
      algorithm: root.algorithm as AntdAiThemeExport['algorithm'],
      components: root.components as AntdAiThemeExport['components'],
      token: root.token as Record<string, number | string>,
    };
  }

  if (root.theme && typeof root.theme === 'object') {
    return normalizeAntdAiExport(root.theme);
  }

  // Flat token dump (only color* keys)
  const colorKeys = Object.keys(root).filter(
    (k) => k.startsWith('color') || k === 'borderRadius',
  );
  if (colorKeys.length >= 2) {
    return { token: root as Record<string, number | string> };
  }

  throw new Error(
    'Unrecognized Ant Design AI export. Expect { algorithm, token } or { theme: { token } }.',
  );
}

function inferArchetype(
  exportDoc: AntdAiThemeExport,
  prompt?: string,
): SkinArchetype {
  if (prompt?.trim()) {
    return parseThemePrompt(prompt).archetype;
  }
  if (isDarkAlgorithm(exportDoc.algorithm)) {
    return 'night';
  }
  const primary = pickHex(exportDoc.token, ['colorPrimary']) || '';
  // Neon cyan / green → night
  if (/^#(0ff|00ffff|39ff14|00ff9|7cff)/i.test(primary)) {
    return 'night';
  }
  return 'enterprise';
}

/**
 * Map Ant Design AI / ThemeEditor token export → portable SkinRecipe.
 * Surfaces fall back to archetype soft-depth defaults so packs are not hue-only.
 */
function recipeFromAntdAiTheme(
  input: unknown,
  options: RecipeFromAntdAiOptions = {},
): SkinRecipe {
  const doc = normalizeAntdAiExport(input);
  const prompt = options.prompt?.trim() || 'Ant Design AI 生成主题';
  const archetype = options.archetype || inferArchetype(doc, options.prompt);
  const preset = getArchetypePreset(archetype);
  const d = preset.seedDefaults;
  const token = doc.token || {};

  const allowNeon = wantsNeonBrief(prompt);
  const colorPrimary = harmonizeBrandHex(
    pickHex(token, ['colorPrimary', 'colorInfo'], '#1677FF') || '#1677FF',
    { allowNeon },
  );
  const colorInfo = harmonizeBrandHex(
    pickHex(token, ['colorInfo'], colorPrimary) || colorPrimary,
    { allowNeon },
  );
  const colorSuccess = harmonizeBrandHex(
    pickHex(token, ['colorSuccess'], d.colorSuccess) || d.colorSuccess,
    { allowNeon: false },
  );
  const colorWarning = harmonizeBrandHex(
    pickHex(token, ['colorWarning'], d.colorWarning) || d.colorWarning,
    { allowNeon: false },
  );
  const colorError = harmonizeBrandHex(
    pickHex(token, ['colorError'], d.colorError) || d.colorError,
    { allowNeon: false },
  );

  const dark = isDarkAlgorithm(doc.algorithm) || archetype === 'night';

  const colorBgBase = harmonizeSurfaceHex(
    pickHex(token, ['colorBgBase', 'colorBgLayout'], d.colorBgBase) ||
      d.colorBgBase,
    'bg',
    dark,
  );
  const colorBgContainer = harmonizeSurfaceHex(
    pickHex(
      token,
      ['colorBgContainer', 'colorBgElevated'],
      dark ? '#151A22' : d.colorBgContainer,
    ) || (dark ? '#151A22' : d.colorBgContainer),
    'container',
    dark,
  );
  const colorTextBase = harmonizeSurfaceHex(
    pickHex(token, ['colorTextBase', 'colorText'], d.colorTextBase) ||
      d.colorTextBase,
    'text',
    dark,
  );
  const colorBorder =
    pickHex(token, ['colorBorder', 'colorBorderSecondary'], d.colorTextBase) ||
    d.colorTextBase;

  const borderRadius =
    pickNumber(token, ['borderRadius', 'borderRadiusLG'], d.borderRadius) ??
    d.borderRadius;
  const controlHeight =
    pickNumber(token, ['controlHeight', 'controlHeightLG'], d.controlHeight) ??
    d.controlHeight;
  const fontSize = pickNumber(token, ['fontSize'], d.fontSize) ?? d.fontSize;
  const lineWidth =
    pickNumber(token, ['lineWidth'], d.lineWidth) ?? d.lineWidth;

  const fallbackId = dark ? 'ai-night' : 'ai-theme';
  const id = slugifyId(options.id || options.label || fallbackId);
  const label =
    options.label ||
    (prompt.length > 28 ? `${preset.label} · AI` : prompt) ||
    preset.label;

  const seed: SkinRecipeSeed = {
    colorPrimary,
    colorInfo,
    colorSuccess,
    colorWarning,
    colorError,
    colorBgBase,
    colorBgContainer,
    colorTextBase,
    colorBorder,
    borderRadius,
    controlHeight,
    fontSize,
    lineWidth,
  };

  return {
    id: id || `ai-${Date.now().toString(36)}`,
    label,
    prompt,
    archetype,
    source: 'ai',
    description: `From Ant Design AI theme export · ${prompt}`,
    mode: dark ? 'dark' : 'light',
    secondary: colorInfo === colorPrimary ? undefined : colorInfo,
    seed,
  };
}

/**
 * Parse JSON text from clipboard / textarea.
 */
function recipeFromAntdAiJson(
  jsonText: string,
  options?: RecipeFromAntdAiOptions,
): SkinRecipe {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (error) {
    throw new Error(
      `Invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  return recipeFromAntdAiTheme(parsed, options);
}

export { normalizeAntdAiExport, recipeFromAntdAiJson, recipeFromAntdAiTheme };
export type { AntdAiThemeExport, RecipeFromAntdAiOptions };
