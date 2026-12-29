import type { SkinPack } from '../types';
import type { SkinRecipe } from './types';

import { getArchetypePreset } from './archetypes';
import { expandChromeCss } from './chrome-css';
import {
  expandAntdComponents,
  expandAntdTokens,
  expandCssVars,
  expandDashboard,
  expandPreferencesColors,
  resolveArchetype,
  resolveSeed,
} from './expand';

function slugifyId(id: string): string {
  return id
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9-]+/g, '-')
    .replaceAll(/-+/g, '-')
    .replaceAll(/^-|-$/g, '');
}

/**
 * Compile a portable SkinRecipe into a runtime SkinPack.
 * Soft-depth: seed → token + full components + cssVars + chromeCss.
 */
function compileSkinRecipe(recipe: SkinRecipe): SkinPack {
  if (!recipe?.id) {
    throw new Error('SkinRecipe.id is required');
  }
  if (!recipe.seed?.colorPrimary) {
    throw new Error('SkinRecipe.seed.colorPrimary is required');
  }

  const id = slugifyId(recipe.id);
  if (!id) {
    throw new Error(`SkinRecipe.id is invalid: ${recipe.id}`);
  }

  const archetype = resolveArchetype(recipe);
  const preset = getArchetypePreset(archetype);
  const resolved = resolveSeed(recipe.seed, archetype, recipe.secondary);
  const colors = expandPreferencesColors(resolved);
  const layout = { ...preset.layout, ...recipe.layout };

  // All shipped skins support dark mode. Default mode is light (night → dark).
  const mode = recipe.mode ?? (archetype === 'night' ? 'dark' : 'light');

  const chromeCss = expandChromeCss(id, resolved, {
    forceLight: false,
    heavyChrome: preset.heavyChrome,
  });

  const pack: SkinPack = {
    id,
    label: recipe.label || preset.label,
    description: recipe.description || recipe.prompt || preset.description,
    source: recipe.source === 'ai' ? 'ai' : 'recipe',
    // Never pin light for recipe packs — dark toggle must work.
    forceLight: false,
    cssVars: expandCssVars(resolved),
    chromeCss,
    preferences: {
      app: {
        compact: layout.compact,
        contentCompact: layout.contentCompact,
        layout: layout.layout,
      },
      navigation: {
        styleType: layout.navigationStyle,
      },
      sidebar: {
        width: layout.sidebarWidth,
      },
      tabbar: {
        enable: true,
        height: layout.tabbarHeight,
        styleType: layout.tabbarStyle,
      },
      theme: {
        builtinType: 'custom',
        ...colors,
        mode,
        radius: layout.radiusRem,
        semiDarkHeader: false,
        semiDarkSidebar: false,
        semiDarkSidebarSub: false,
      },
    },
    antd: {
      token: expandAntdTokens(resolved, archetype),
      components: expandAntdComponents(resolved, archetype),
    },
    dashboard: expandDashboard(resolved),
  };

  return pack;
}

export { compileSkinRecipe, slugifyId };
