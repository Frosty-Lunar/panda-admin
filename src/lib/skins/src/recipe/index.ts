export { ARCHETYPE_PRESETS, getArchetypePreset } from './archetypes';
export type { ArchetypePreset } from './archetypes';

export { expandChromeCss } from './chrome-css';
export type { ChromeCssOptions } from './chrome-css';

export {
  adjustLightness,
  adjustSaturation,
  contrastText,
  harmonizeBrandHex,
  harmonizeSurfaceHex,
  hexToHslCssVar,
  hexToHslPreference,
  mixHex,
  normalizeHex,
  wantsNeonBrief,
  withAlpha,
} from './color-utils';

export { compileSkinRecipe, slugifyId } from './compile';

export { emitRecipeJson, emitSkinCss, emitSkinPackTs } from './emit';

export {
  expandAntdComponents,
  expandAntdTokens,
  expandCssVars,
  expandDashboard,
  expandPreferencesColors,
  resolveArchetype,
  resolveSeed,
} from './expand';

export {
  normalizeAntdAiExport,
  recipeFromAntdAiJson,
  recipeFromAntdAiTheme,
} from './from-antd-ai';
export type {
  AntdAiThemeExport,
  RecipeFromAntdAiOptions,
} from './from-antd-ai';

export { parseThemePrompt, recipeFromPrompt } from './prompt';
export type { PromptParseResult } from './prompt';

export type {
  SkinArchetype,
  SkinRecipe,
  SkinRecipeLayout,
  SkinRecipeSeed,
} from './types';
