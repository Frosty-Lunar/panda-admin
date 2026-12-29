/**
 * Emit SkinPack / SkinRecipe as TypeScript or JSON source for the factory CLI.
 */

import type { SkinPack } from '../types';
import type { SkinRecipe } from './types';

function stableStringify(value: unknown, indent = 2): string {
  return `${JSON.stringify(value, null, indent)}\n`;
}

/** Emit recipe JSON (AI intermediate / drop into recipes/). */
function emitRecipeJson(recipe: SkinRecipe): string {
  return stableStringify(recipe);
}

/**
 * Emit a hand-editable SkinPack module.
 * Uses JSON embedding to avoid complex AST printing.
 */
function emitSkinPackTs(pack: SkinPack): string {
  const body = JSON.stringify(pack, null, 2);
  return `import type { SkinPack } from '../types';

/**
 * Auto-generated SkinPack — refine by hand if needed.
 * Source: ${pack.source ?? 'recipe'} | id: ${pack.id}
 */
const pack = ${body} as SkinPack;

export { pack };
export default pack;
`;
}

/** Minimal shell CSS for data-skin scoped variables (optional polish file). */
function emitSkinCss(pack: SkinPack): string {
  const id = pack.id;
  const vars = pack.cssVars ?? {};
  const lines = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`);
  return `/* Auto-generated chrome for data-skin="${id}" */
html[data-skin='${id}']:not(.dark),
html[data-skin='${id}']:not(.dark).light {
${lines.join('\n')}
  color-scheme: light;
}
`;
}

export { emitRecipeJson, emitSkinCss, emitSkinPackTs };
