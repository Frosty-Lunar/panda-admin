import type { SkinPack } from '../types';

import {
  injectSkinChromeCss,
  skinPreferencePins,
  syncSkinShellVars,
} from './apply-chrome';

/**
 * Apply a compiled SkinPack to the live document (chrome + data-skin).
 * Preference pin merge is returned so the app can call updatePreferences.
 */
function applySkinPackToDocument(
  pack: SkinPack,
  options?: { isDark?: boolean },
): Record<string, unknown> {
  if (typeof document === 'undefined') {
    return skinPreferencePins(pack);
  }
  const root = document.documentElement;
  root.dataset.skin = pack.id;

  const isDark =
    options?.isDark ?? (!pack.forceLight && root.classList.contains('dark'));

  if (pack.forceLight) {
    root.classList.remove('dark');
  }

  syncSkinShellVars(pack, isDark);
  injectSkinChromeCss(pack);
  return skinPreferencePins(pack);
}

export { applySkinPackToDocument };
