import type { SkinId, SkinPack } from './types';

import { enterpriseSkin } from './packs/enterprise';
import { recipePacks } from './packs/from-recipes';
import { softSkin } from './packs/soft';

const DEFAULT_SKIN_ID: SkinId = 'enterprise';

const skinRegistry: Record<string, SkinPack> = {
  [enterpriseSkin.id]: enterpriseSkin,
  [softSkin.id]: softSkin,
};

// Register AI / recipe factory packs (anime-cute, medical-clean, finance-trust, …)
for (const pack of recipePacks) {
  skinRegistry[pack.id] = pack;
}

function listSkins(): SkinPack[] {
  return Object.values(skinRegistry);
}

function hasSkin(id: null | string | undefined): boolean {
  if (!id) {
    return false;
  }
  return Object.prototype.hasOwnProperty.call(skinRegistry, id);
}

/**
 * Resolve skin by id. Unknown / empty → enterprise (safe factory default).
 */
function getSkin(id?: null | string): SkinPack {
  if (id && hasSkin(id)) {
    const pack = skinRegistry[id];
    if (pack) {
      return pack;
    }
  }
  const fallback = skinRegistry[DEFAULT_SKIN_ID];
  if (!fallback) {
    throw new Error(`Default skin "${DEFAULT_SKIN_ID}" is not registered`);
  }
  return fallback;
}

/**
 * Register or replace a skin at runtime (for app-level custom packs).
 * Built-ins can be overridden if a delivery project needs a fork pack.
 */
function registerSkin(pack: SkinPack): void {
  skinRegistry[pack.id] = pack;
}

/**
 * Compile + register a SkinRecipe-shaped pack already compiled by compileSkinRecipe.
 * Convenience for delivery scripts that load external JSON at boot.
 */
function registerCompiledSkin(pack: SkinPack): SkinPack {
  registerSkin(pack);
  return pack;
}

export {
  DEFAULT_SKIN_ID,
  getSkin,
  hasSkin,
  listSkins,
  registerCompiledSkin,
  registerSkin,
  skinRegistry,
};
