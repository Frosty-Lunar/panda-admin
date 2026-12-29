import { describe, expect, it } from 'vitest';

import { listSkins, syncSkinShellVars } from '../../index';

const SURFACE_RE =
  /background|sidebar|header|card|muted|popover|secondary|accent|menu|input-background|heavy/;
const BRAND_RE = /primary|destructive|success|warning|foreground|ring/;

describe('skin dark-mode hygiene', () => {
  const packs = listSkins();

  it('registers expected factory skins', () => {
    const ids = packs.map((p) => p.id).toSorted();
    expect(ids).toEqual(
      [
        'anime-cute',
        'blossom',
        'bootstrap',
        'cartoon',
        'edu-warm',
        'enterprise',
        'finance-trust',
        'geek',
        'glass',
        'illustration',
        'lark',
        'medical-clean',
        'mui',
        'paper',
        'shadcn',
        'soft',
      ].toSorted(),
    );
  });

  it.each(packs.map((p) => [p.id, p] as const))(
    '%s: forceLight is false (dark toggle allowed)',
    (_id, pack) => {
      expect(pack.forceLight).toBe(false);
    },
  );

  it.each(packs.map((p) => [p.id, p] as const))(
    '%s: dark shell does not keep light surface pins',
    (_id, pack) => {
      document.documentElement.removeAttribute('style');
      document.documentElement.classList.remove('dark');

      const cssVars = pack.cssVars ?? {};
      const hasShellPins = Object.keys(cssVars).length > 0;
      let lightBg = '';

      if (hasShellPins) {
        syncSkinShellVars(pack, false);
        lightBg =
          document.documentElement.style.getPropertyValue('--background');
        syncSkinShellVars(pack, true);
      }

      const unclearedKeys = Object.keys(cssVars).filter(
        (key) => document.documentElement.style.getPropertyValue(key) !== '',
      );
      expect(hasShellPins).toBe(pack.id !== 'enterprise');
      expect(lightBg.length > 0).toBe(pack.id !== 'enterprise');
      expect(
        unclearedKeys,
        `${pack.id} should clear shell vars in dark`,
      ).toEqual([]);
    },
  );

  it.each(packs.map((p) => [p.id, p] as const))(
    '%s: chrome/css dark contract',
    (_id, pack) => {
      const isEnterprise = pack.id === 'enterprise';
      const isSoft = pack.id === 'soft';
      const isRecipe = !isEnterprise && !isSoft;
      const chromeCss = pack.chromeCss ?? '';

      expect(Boolean(pack.chromeCss), 'recipe needs chromeCss').toBe(isRecipe);
      expect(Boolean(pack.cssVars)).toBe(!isEnterprise);
      expect(!isRecipe || /:not\(\.dark\)/.test(chromeCss)).toBe(true);
      expect(!isRecipe || /\.dark/.test(chromeCss)).toBe(true);
      expect(!isRecipe || /--primary/.test(chromeCss)).toBe(true);
    },
  );

  it('prints audit table', () => {
    const rows = packs.map((p) => {
      const keys = Object.keys(p.cssVars || {});
      const surfaceVars = keys.filter((k) => SURFACE_RE.test(k));
      const brandVars = keys.filter((k) => BRAND_RE.test(k));
      const chrome = p.chromeCss || '';
      const antdSurface = Object.keys(p.antd?.token || {}).filter((k) =>
        /Bg|Container|Layout|colorBg|colorText|colorBorder|colorFill/.test(k),
      );
      return {
        id: p.id,
        mode: p.preferences?.theme?.mode ?? null,
        forceLight: !!p.forceLight,
        cssVars: keys.length,
        surface: surfaceVars.length,
        brand: brandVars.length,
        brandKeys: brandVars,
        chrome: !!p.chromeCss,
        chromeDark: /\.dark/.test(chrome),
        antdSurface: antdSurface.length,
        antdSurfaceKeys: antdSurface.slice(0, 10),
      };
    });

    console.log(`\n[skin-dark-audit]\n${JSON.stringify(rows, null, 2)}`);
    expect(rows.length).toBeGreaterThanOrEqual(6);
  });
});
