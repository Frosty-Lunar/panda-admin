#!/usr/bin/env node
/**
 * Skin factory CLI — prompt / recipe → src/lib/skins artifacts.
 *
 * Usage:
 *   node src/lib/skins/scripts/generate-skin.mjs --prompt "动漫主题，偏可爱，大量的粉色和蓝色" --id anime-cute
 *   node src/lib/skins/scripts/generate-skin.mjs --recipe src/lib/skins/recipes/anime-cute.json
 *   node src/lib/skins/scripts/generate-skin.mjs --list-archetypes
 *
 * Runtime registration still happens via src/packs/from-recipes.ts
 * (import the new recipe module there after generation).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = resolve(__dirname, '..');
const SRC = join(PKG_ROOT, 'src');

const ARCHETYPES = {
  enterprise: { primary: '#1677FF', label: 'Enterprise' },
  cartoon: { primary: '#225555', label: 'Cartoon' },
  anime: { primary: '#FF6B9D', secondary: '#5B8FF9', label: 'Anime Cute' },
  medical: { primary: '#0D9488', label: 'Medical Clean' },
  finance: { primary: '#1B4F72', label: 'Finance Trust' },
  education: { primary: '#4F46E5', label: 'Education Warm' },
  night: { primary: '#22D3EE', label: 'Night Geek' },
};

const ARCHETYPE_KEYWORDS = [
  {
    archetype: 'anime',
    words: [
      '动漫',
      '二次元',
      '可爱',
      '粉',
      'anime',
      'cute',
      'kawaii',
      'pastel',
      '少女',
    ],
  },
  {
    archetype: 'cartoon',
    words: ['卡通', 'cartoon', '手绘', '厚描边', '奶油', '软萌'],
  },
  {
    archetype: 'medical',
    words: ['医疗', '医院', '健康', 'clinic', 'medical', '养生', '药房'],
  },
  {
    archetype: 'finance',
    words: ['金融', '银行', '政务', '财政', 'finance', '证券', '保险'],
  },
  {
    archetype: 'education',
    words: ['教育', '学校', '培训', 'education', '校园', '课程', '教务'],
  },
  {
    archetype: 'night',
    words: ['暗色', '夜间', '极客', 'dark', 'night', '赛博', 'cyber'],
  },
  {
    archetype: 'enterprise',
    words: ['企业', '后台', 'saas', 'enterprise', '商务', '管理'],
  },
];

const COLOR_HINTS = [
  { hex: '#FF6B9D', words: ['粉', 'pink', '玫红', '桃红'] },
  { hex: '#5B8FF9', words: ['蓝', 'blue', '靛蓝', '天蓝'] },
  { hex: '#225555', words: ['青', 'teal', '墨绿', '深青'] },
  { hex: '#0D9488', words: ['青绿'] },
  { hex: '#1B4F72', words: ['深蓝', 'navy', '藏青'] },
  { hex: '#7C3AED', words: ['紫', 'violet'] },
  { hex: '#EA580C', words: ['橙', 'orange'] },
  { hex: '#16A34A', words: ['绿', 'green'] },
];

function slugify(id) {
  return id
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9-]+/g, '-')
    .replaceAll(/-+/g, '-')
    .replaceAll(/^-|-$/g, '');
}

function scoreArchetype(prompt) {
  const text = prompt.toLowerCase();
  let best = 'enterprise';
  let bestScore = 0;
  for (const row of ARCHETYPE_KEYWORDS) {
    let score = 0;
    for (const w of row.words) {
      if (text.includes(w.toLowerCase())) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = row.archetype;
    }
  }
  return best;
}

function extractColors(prompt) {
  const found = [];
  const hexRe = /#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g;
  let m;
  while ((m = hexRe.exec(prompt))) found.push(m[0]);
  const text = prompt.toLowerCase();
  for (const row of COLOR_HINTS) {
    if (row.words.some((w) => text.includes(w.toLowerCase())))
      found.push(row.hex);
  }
  return [...new Set(found)];
}

function recipeFromPrompt(prompt, id) {
  const archetype = scoreArchetype(prompt);
  const defaults = ARCHETYPES[archetype];
  const colors = extractColors(prompt);
  let colorPrimary = colors[0] || defaults.primary;
  let secondary = colors[1] || defaults.secondary;
  if (archetype === 'anime') {
    if (!secondary) secondary = '#5B8FF9';
    if (colors.includes('#FF6B9D')) colorPrimary = '#FF6B9D';
    if (colors.includes('#5B8FF9')) secondary = '#5B8FF9';
  }
  const skinId = slugify(id || `${archetype}-skin`);
  return {
    id: skinId,
    label: defaults.label,
    prompt,
    archetype,
    source: 'ai',
    description: `AI/启发式生成：${prompt}`,
    mode: archetype === 'night' ? 'dark' : 'light',
    secondary,
    seed: {
      colorPrimary,
      colorInfo: secondary,
    },
  };
}

function emitRecipeTs(recipe) {
  return `import type { SkinRecipe } from '../recipe/types';

const ${camel(recipe.id)}Recipe: SkinRecipe = ${JSON.stringify(recipe, null, 2)};

export { ${camel(recipe.id)}Recipe };
`;
}

function camel(id) {
  return id.replaceAll(/-([a-z])/g, (_, c) => c.toUpperCase());
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (
      a === '--prompt' ||
      a === '--id' ||
      a === '--recipe' ||
      a === '--out-dir'
    ) {
      out[a.slice(2)] = argv[++i];
    } else if (a === '--list-archetypes' || a === '--help' || a === '-h') {
      out[a.replace(/^--?/, '')] = true;
    } else {
      out._.push(a);
    }
  }
  return out;
}

function patchFromRecipes(recipeId, exportName) {
  const path = join(SRC, 'packs', 'from-recipes.ts');
  if (!existsSync(path)) {
    console.warn('from-recipes.ts missing — skip auto-register');
    return;
  }
  let src = readFileSync(path, 'utf8');
  const importLine = `import { ${exportName} } from '../recipes/${recipeId}';`;
  if (!src.includes(importLine)) {
    // insert after last recipes import
    const importRe = /import \{[^}]+\} from '\.\.\/recipes\/[^']+';\n/g;
    let last = null;
    let m;
    while ((m = importRe.exec(src))) last = m;
    if (last) {
      const idx = last.index + last[0].length;
      src = `${src.slice(0, idx) + importLine}\n${src.slice(idx)}`;
    } else {
      src = src.replace(
        "import type { SkinRecipe } from '../recipe/types';\n",
        `import type { SkinRecipe } from '../recipe/types';\n\n${importLine}\n`,
      );
    }
  }
  // ensure array membership
  if (
    !new RegExp(`\\b${exportName}\\b`).test(
      src.split('RECIPE_DOCUMENTS')[1] || '',
    )
  ) {
    src = src.replace(
      /const RECIPE_DOCUMENTS: SkinRecipe\[\] = \[/,
      `const RECIPE_DOCUMENTS: SkinRecipe[] = [\n  ${exportName},`,
    );
  }
  writeFileSync(path, src, 'utf8');
  process.stdout.write(`Patched from-recipes.ts with ${recipeId}\n`);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) {
    process.stdout.write(`Usage:
  --prompt "..." [--id my-skin]   Generate recipe from NL prompt
  --recipe path.json             Copy/normalize external recipe JSON
  --list-archetypes              Show archetype ids
`);
    return;
  }
  if (args['list-archetypes']) {
    process.stdout.write(`${Object.keys(ARCHETYPES).join('\n')}\n`);
    return;
  }

  let recipe;
  if (args.prompt) {
    recipe = recipeFromPrompt(args.prompt, args.id);
  } else if (args.recipe) {
    recipe = JSON.parse(readFileSync(resolve(args.recipe), 'utf8'));
    if (args.id) recipe.id = slugify(args.id);
  } else {
    console.error('Provide --prompt or --recipe. Use --help for usage.');
    process.exit(1);
  }

  recipe.id = slugify(recipe.id);
  const exportName = `${camel(recipe.id)}Recipe`;

  const recipesDir = join(SRC, 'recipes');
  const jsonDir = join(PKG_ROOT, 'recipes');
  mkdirSync(recipesDir, { recursive: true });
  mkdirSync(jsonDir, { recursive: true });

  const tsPath = join(recipesDir, `${recipe.id}.ts`);
  const jsonPath = join(jsonDir, `${recipe.id}.json`);
  writeFileSync(tsPath, emitRecipeTs(recipe), 'utf8');
  writeFileSync(jsonPath, `${JSON.stringify(recipe, null, 2)}\n`, 'utf8');
  patchFromRecipes(recipe.id, exportName);

  process.stdout.write(
    `Generated:
${tsPath}
${jsonPath}

Set VITE_APP_SKIN=${recipe.id} and clear preferences cache / bump NAMESPACE.
`,
  );
}

main();
