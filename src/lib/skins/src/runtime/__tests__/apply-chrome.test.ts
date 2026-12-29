import type { SkinPack } from '../../types';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { syncSkinShellVars } from '../apply-chrome';

describe('syncSkinShellVars', () => {
  const pack = {
    id: 'finance-trust',
    label: 'Finance',
    forceLight: false,
    preferences: {},
    cssVars: {
      '--background': '210 20% 96%',
      '--sidebar': '210 20% 96%',
      '--primary': '205 60% 28%',
    },
  } as SkinPack;

  beforeEach(() => {
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
  });

  afterEach(() => {
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
  });

  it('applies light shell vars when not dark', () => {
    syncSkinShellVars(pack, false);
    expect(
      document.documentElement.style.getPropertyValue('--background'),
    ).toBe('210 20% 96%');
  });

  it('clears light shell vars in dark mode so framework dark can win', () => {
    syncSkinShellVars(pack, false);
    syncSkinShellVars(pack, true);
    expect(
      document.documentElement.style.getPropertyValue('--background'),
    ).toBe('');
    expect(document.documentElement.style.getPropertyValue('--sidebar')).toBe(
      '',
    );
  });

  it('forceLight keeps light vars even if isDark true', () => {
    const soft = { ...pack, forceLight: true, id: 'soft' } as SkinPack;
    syncSkinShellVars(soft, true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(
      document.documentElement.style.getPropertyValue('--background'),
    ).toBe('210 20% 96%');
  });
});
