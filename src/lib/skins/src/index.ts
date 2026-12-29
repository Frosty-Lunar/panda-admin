export { DEFAULT_DASHBOARD, resolveSkinDashboard } from './dashboard';

export type { ResolvedSkinDashboard } from './dashboard';
export { enterpriseSkin } from './packs/enterprise';
export { RECIPE_DOCUMENTS, recipePacks } from './packs/from-recipes';
export { softSkin } from './packs/soft';

export {
  ARCHETYPE_PRESETS,
  compileSkinRecipe,
  emitRecipeJson,
  emitSkinCss,
  emitSkinPackTs,
  getArchetypePreset,
  normalizeAntdAiExport,
  parseThemePrompt,
  recipeFromAntdAiJson,
  recipeFromAntdAiTheme,
  recipeFromPrompt,
  slugifyId,
} from './recipe';

export type {
  AntdAiThemeExport,
  RecipeFromAntdAiOptions,
  SkinArchetype,
  SkinRecipe,
  SkinRecipeLayout,
  SkinRecipeSeed,
} from './recipe';

export {
  DEFAULT_SKIN_ID,
  getSkin,
  hasSkin,
  listSkins,
  registerCompiledSkin,
  registerSkin,
  skinRegistry,
} from './registry';

export {
  applySkinPackToDocument,
  injectSkinChromeCss,
  skinPreferencePins,
  syncSkinShellVars,
} from './runtime';
export type {
  BuiltinSkinId,
  SkinAntdTheme,
  SkinDashboard,
  SkinId,
  SkinPack,
  SkinSource,
} from './types';
