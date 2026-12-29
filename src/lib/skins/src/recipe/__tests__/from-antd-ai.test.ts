import { describe, expect, it } from 'vitest';

import { harmonizeBrandHex } from '../color-utils';
import { compileSkinRecipe } from '../compile';
import {
  normalizeAntdAiExport,
  recipeFromAntdAiJson,
  recipeFromAntdAiTheme,
} from '../from-antd-ai';
import { recipeFromPrompt } from '../prompt';

describe('recipeFromAntdAiTheme', () => {
  const cyberpunk = {
    algorithm: 'dark',
    token: {
      colorPrimary: '#00ffff',
      colorSuccess: '#00ff9d',
      colorWarning: '#fff500',
      colorError: '#ff2a6d',
      colorInfo: '#d300c5',
      colorTextBase: '#e0f7ff',
      colorBgBase: '#0a0b1e',
      borderRadius: 4,
    },
  };

  it('maps AI export tokens into a soft-depth recipe (softens pure neon by default)', () => {
    const recipe = recipeFromAntdAiTheme(cyberpunk, {
      id: 'cyber-soft',
      label: '赛博',
      prompt: '赛博朋克风',
    });

    expect(recipe.id).toBe('cyber-soft');
    expect(recipe.source).toBe('ai');
    expect(recipe.mode).toBe('dark');
    expect(recipe.archetype).toBe('night');
    // pure #00FFFF is too harsh unless 霓虹 is requested
    expect(recipe.seed.colorPrimary).not.toBe('#00FFFF');
    expect(recipe.seed.colorPrimary).toMatch(/^#[0-9A-F]{6}$/);
    expect(recipe.seed.colorBgBase).toBe('#0A0B1E');
    expect(recipe.seed.borderRadius).toBe(4);
    expect(recipe.seed.colorBgContainer).toBeTruthy();
  });

  it('keeps pure neon when brief asks for 霓虹', () => {
    const recipe = recipeFromAntdAiTheme(cyberpunk, {
      id: 'cyber-neon',
      label: '赛博霓虹',
      prompt: '赛博朋克 霓虹青',
    });
    expect(recipe.seed.colorPrimary).toBe('#00FFFF');
  });

  it('accepts nested theme wrapper and compiles chrome', () => {
    const recipe = recipeFromAntdAiTheme(
      { theme: cyberpunk },
      { id: 'cyber-wrap', prompt: '赛博 霓虹' },
    );
    const pack = compileSkinRecipe(recipe);

    expect(pack.id).toBe('cyber-wrap');
    expect(pack.chromeCss).toContain(`data-skin='cyber-wrap'`);
    expect(pack.antd?.components?.Input).toBeTruthy();
    expect(pack.antd?.components?.Layout).toBeTruthy();
    expect(pack.cssVars?.['--background']).toBeTruthy();
    expect(pack.forceLight).toBe(false);
  });

  it('parses JSON text', () => {
    const recipe = recipeFromAntdAiJson(JSON.stringify(cyberpunk), {
      id: 'from-json',
      prompt: '科技感暗色',
    });
    expect(recipe.id).toBe('from-json');
    expect(recipe.seed.colorPrimary).not.toBe('#00FFFF');
  });

  it('normalize rejects garbage', () => {
    expect(() => normalizeAntdAiExport({ foo: 1 })).toThrow(/Unrecognized/);
  });
});

describe('harmonizeBrandHex', () => {
  it('desaturates pure cyan', () => {
    const soft = harmonizeBrandHex('#00FFFF');
    expect(soft).not.toBe('#00FFFF');
  });

  it('keeps neon when allowed', () => {
    expect(harmonizeBrandHex('#00FFFF', { allowNeon: true })).toBe('#00FFFF');
  });
});

describe('recipeFromPrompt style keywords', () => {
  it('scores cyberpunk as night', () => {
    const recipe = recipeFromPrompt('赛博朋克风，霓虹青，暗色科技感', {
      id: 'prompt-cyber',
    });
    expect(recipe.archetype).toBe('night');
    expect(recipe.mode).toBe('dark');
  });
});
