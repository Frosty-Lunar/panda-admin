import type { SkinPack, SkinRecipe } from '@panda/skins';

import { shallowRef } from 'vue';

import { updatePreferences } from '@panda/preferences';
import {
  applySkinPackToDocument,
  compileSkinRecipe,
  getSkin,
  hasSkin,
  registerSkin,
} from '@panda/skins';

/**
 * Factory skin from VITE_APP_SKIN (production path).
 * DEV lab may override via sessionStorage preview recipe.
 */
const factorySkin = getSkin(import.meta.env.VITE_APP_SKIN);

const PREVIEW_RECIPE_KEY = 'panda-dev-skin-recipe';

const activeSkinRef = shallowRef<SkinPack>(factorySkin);

function isDocumentDark(): boolean {
  return document.documentElement.classList.contains('dark');
}

function readPreviewRecipe(): null | SkinRecipe {
  if (!import.meta.env.DEV || typeof sessionStorage === 'undefined') {
    return null;
  }
  const raw = sessionStorage.getItem(PREVIEW_RECIPE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SkinRecipe;
  } catch {
    sessionStorage.removeItem(PREVIEW_RECIPE_KEY);
    return null;
  }
}

function applyPack(pack: SkinPack): SkinPack {
  registerSkin(pack);
  activeSkinRef.value = pack;
  const pins = applySkinPackToDocument(pack, { isDark: isDocumentDark() });
  // Layout belongs to the user, never to a skin's demo preset.
  if (pins.theme) updatePreferences({ theme: pins.theme });
  return pack;
}

/**
 * Boot: restore DEV preview recipe if any, else factory skin.
 */
function initActiveSkin(): SkinPack {
  const recipe = readPreviewRecipe();
  if (recipe?.id && recipe.seed?.colorPrimary) {
    try {
      const pack = compileSkinRecipe(recipe);
      return applyPack(pack);
    } catch {
      sessionStorage.removeItem(PREVIEW_RECIPE_KEY);
    }
  }
  return applyPack(factorySkin);
}

function getActiveSkin(): SkinPack {
  return activeSkinRef.value || factorySkin;
}

/**
 * Production skin switch. The skin id is independent from layout preferences;
 * only the selected skin's visual tokens are applied.
 */
function setActiveSkin(id: string, persistPreview = true): SkinPack {
  if (!hasSkin(id)) {
    return applyPack(factorySkin);
  }
  if (
    persistPreview &&
    import.meta.env.DEV &&
    typeof sessionStorage !== 'undefined'
  ) {
    sessionStorage.removeItem(PREVIEW_RECIPE_KEY);
  }
  return applyPack(getSkin(id));
}

/**
 * DEV-only: compile + preview a recipe (session restore on reload).
 */
function previewSkinRecipe(recipe: SkinRecipe): SkinPack {
  if (!import.meta.env.DEV) {
    throw new Error('previewSkinRecipe is only available in development');
  }
  const pack = compileSkinRecipe(recipe);
  sessionStorage.setItem(PREVIEW_RECIPE_KEY, JSON.stringify(recipe));
  return applyPack(pack);
}

/**
 * DEV-only: drop preview and restore factory env skin.
 */
function clearSkinPreview(): SkinPack {
  if (import.meta.env.DEV && typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(PREVIEW_RECIPE_KEY);
  }
  return applyPack(factorySkin);
}

function isPreviewingSkin(): boolean {
  return (
    import.meta.env.DEV &&
    typeof sessionStorage !== 'undefined' &&
    Boolean(sessionStorage.getItem(PREVIEW_RECIPE_KEY))
  );
}

/**
 * Switch among registered built-in packs (DEV convenience).
 */
function previewRegisteredSkin(id: string): SkinPack {
  if (!import.meta.env.DEV) {
    throw new Error('previewRegisteredSkin is only available in development');
  }
  if (!hasSkin(id)) {
    throw new Error(`Unknown skin id: ${id}`);
  }
  // Persist as a minimal recipe so reload keeps it only if user used AI recipe;
  // for builtins clear recipe and apply pack directly (reload falls back to env).
  sessionStorage.removeItem(PREVIEW_RECIPE_KEY);
  return applyPack(getSkin(id));
}

export {
  activeSkinRef,
  clearSkinPreview,
  factorySkin,
  getActiveSkin,
  initActiveSkin,
  isPreviewingSkin,
  previewRegisteredSkin,
  previewSkinRecipe,
  setActiveSkin,
};
