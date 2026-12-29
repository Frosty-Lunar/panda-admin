import { describe, expect, it } from 'vitest';

import { enrichGeekPack } from '../../packs/enrich-geek';
import {
  enrichGlassPack,
  enrichLarkPack,
  enrichMuiPack,
  enrichShadcnPack,
} from '../../packs/enrich-official';
import { animeCuteRecipe } from '../../recipes/anime-cute';
import { blossomRecipe } from '../../recipes/blossom';
import { geekRecipe } from '../../recipes/geek';
import { glassRecipe } from '../../recipes/glass';
import { larkRecipe } from '../../recipes/lark';
import { medicalCleanRecipe } from '../../recipes/medical-clean';
import { muiRecipe } from '../../recipes/mui';
import { shadcnRecipe } from '../../recipes/shadcn';
import { compileSkinRecipe, recipeFromPrompt, slugifyId } from '../index';

describe('skin recipe compiler', () => {
  it('slugifies ids', () => {
    expect(slugifyId('Anime Cute!')).toBe('anime-cute');
  });

  it('compiles anime prompt recipe to a distinct pack', () => {
    const recipe = recipeFromPrompt('动漫主题，偏可爱，大量的粉色和蓝色', {
      id: 'anime-cute-test',
      source: 'ai',
    });
    const pack = compileSkinRecipe(recipe);

    expect(pack.id).toBe('anime-cute-test');
    expect(pack.source).toBe('ai');
    expect(pack.forceLight).toBe(false);
    expect(pack.preferences.theme?.colorPrimary).toMatch(/^hsl\(/);
    expect(pack.antd?.token?.colorPrimary).toBeTruthy();
    expect(pack.antd?.token?.borderRadius).toBeGreaterThanOrEqual(12);
    expect(pack.cssVars?.['--background']).toBeTruthy();
    expect(pack.cssVars?.['--sidebar']).toBeTruthy();
    // brand colors live on preferences, not cssVars (dark clear safety)
    expect(pack.cssVars?.['--primary']).toBeFalsy();
    expect(pack.dashboard?.chartPalette?.length).toBeGreaterThanOrEqual(4);
  });

  it('soft-depth: full component map + chrome css (not just primary hue)', () => {
    const pack = compileSkinRecipe(animeCuteRecipe);

    const components = pack.antd?.components ?? {};
    // soft.ts coverage
    for (const name of [
      'Button',
      'Input',
      'InputNumber',
      'Select',
      'DatePicker',
      'Table',
      'Modal',
      'Menu',
      'Layout',
      'Card',
      'Dropdown',
      'Pagination',
      'Tag',
      'Checkbox',
      'Radio',
      'Tabs',
      'Drawer',
    ]) {
      expect(components[name], `missing component ${name}`).toBeTruthy();
    }

    expect(pack.antd?.token?.controlOutline).toBe('transparent');
    expect(pack.antd?.token?.colorPrimaryBg).toBeTruthy();
    expect(pack.antd?.components?.Input?.activeShadow).toBe('none');
    expect(pack.antd?.components?.Layout?.bodyBg).toBeTruthy();
    expect(pack.antd?.components?.Select?.selectorBg).toBeTruthy();

    expect(pack.chromeCss).toBeTruthy();
    expect(pack.chromeCss).toContain(`data-skin='anime-cute'`);
    expect(pack.chromeCss).toContain('.ant-input');
    expect(pack.chromeCss).toContain('.panda-layout-sidebar');
    expect(pack.chromeCss).toContain('.ant-descriptions');
    expect(pack.chromeCss).toContain('.ant-card-head');
    expect(pack.chromeCss).toContain('--menu-item-active-color');
    expect(pack.chromeCss).toContain('--menu-item-hover-background-color');
    expect(pack.chromeCss).toContain('.panda-menu');
    expect(pack.chromeCss).toContain('box-shadow: none');
    expect(pack.chromeCss).toContain("html[data-skin='anime-cute'].dark");
  });

  it('medical vs finance differ in density and surfaces', () => {
    const medical = compileSkinRecipe(medicalCleanRecipe);
    const finance = compileSkinRecipe(
      recipeFromPrompt('金融后台，深蓝稳重', { id: 'fin-x' }),
    );

    expect(medical.forceLight).toBe(false);
    expect(medical.preferences.theme?.radius).not.toBe(
      finance.preferences.theme?.radius,
    );
    expect(medical.antd?.token?.colorPrimary).not.toBe(
      finance.antd?.token?.colorPrimary,
    );
    expect(finance.preferences.app?.compact).toBe(true);
    expect(medical.chromeCss).toContain('.ant-select-dropdown');
    expect(medical.chromeCss).toContain("html[data-skin='medical-clean'].dark");
    expect(medical.antd?.components?.Table?.headerBg).toBeTruthy();
    // finance is not forceLight but still gets full soft-depth chrome
    expect(finance.chromeCss).toContain('.ant-input');
    expect(finance.chromeCss).toContain('--menu-item-active-color');
    expect(finance.chromeCss).toContain('.panda-layout-sidebar');
    expect(finance.chromeCss).toContain("html[data-skin='fin-x'].dark");
    expect(finance.forceLight).toBe(false);
  });

  it('compiles Ant Design 桃花缘 / blossom official seeds', () => {
    const pack = compileSkinRecipe(blossomRecipe);
    expect(pack.id).toBe('blossom');
    expect(pack.forceLight).toBe(false);
    expect(pack.antd?.token?.colorPrimary).toBe('#ED4192');
    expect(pack.antd?.token?.borderRadius).toBe(16);
    expect(pack.antd?.components?.Layout?.bodyBg).toMatch(/#fff4fa/i);
    expect(pack.chromeCss).toContain("data-skin='blossom'");
    expect(pack.chromeCss).toContain("html[data-skin='blossom'].dark");
    expect(pack.cssVars?.['--background']).toBeTruthy();
    // brand not pinned in cssVars (dark-safe)
    expect(pack.cssVars?.['--primary']).toBeFalsy();
  });

  it('compiles Ant Design 极客 / geek with neon chrome', () => {
    const pack = enrichGeekPack(compileSkinRecipe(geekRecipe));
    expect(pack.id).toBe('geek');
    expect(pack.forceLight).toBe(false);
    expect(pack.preferences.theme?.mode).toBe('dark');
    expect(pack.antd?.token?.colorPrimary).toBe('#39FF14');
    expect(pack.antd?.token?.borderRadius).toBe(0);
    expect(pack.antd?.token?.lineWidth).toBe(2);
    expect(pack.antd?.components?.Layout?.bodyBg).toBe('#030603');
    expect(pack.chromeCss).toContain("data-skin='geek'");
    expect(pack.chromeCss).toContain('39FF14');
    expect(pack.chromeCss).toContain("html[data-skin='geek'].dark");
    // brand still not pinned only in light cssVars path for dark-clear safety of surfaces
    expect(pack.cssVars?.['--background']).toBeTruthy();
  });

  it('compiles Ant Design MUI / shadcn / glass / lark official seeds', () => {
    const mui = enrichMuiPack(compileSkinRecipe(muiRecipe));
    expect(mui.id).toBe('mui');
    expect(mui.antd?.token?.colorPrimary).toBe('#1976d2');
    expect(mui.antd?.components?.Layout?.headerBg).toBe('#1976d2');
    expect(mui.chromeCss).toContain("data-skin='mui'");

    const shadcn = enrichShadcnPack(compileSkinRecipe(shadcnRecipe));
    expect(shadcn.id).toBe('shadcn');
    expect(shadcn.antd?.token?.colorPrimary).toBe('#18181b');
    expect(shadcn.chromeCss).toContain("data-skin='shadcn'");

    const glass = enrichGlassPack(compileSkinRecipe(glassRecipe));
    expect(glass.id).toBe('glass');
    expect(glass.chromeCss).toContain('backdrop-filter');
    expect(glass.antd?.token?.borderRadius).toBe(12);

    const lark = enrichLarkPack(compileSkinRecipe(larkRecipe));
    expect(lark.id).toBe('lark');
    expect(lark.antd?.token?.colorPrimary).toBe('#00B96B');
    expect(lark.antd?.components?.Layout?.bodyBg).toMatch(/#f7fbf8/i);
  });

  it('requires primary seed', () => {
    expect(() =>
      compileSkinRecipe({
        id: 'bad',
        label: 'Bad',
        seed: { colorPrimary: '' },
      } as any),
    ).toThrow(/colorPrimary/);
  });
});
