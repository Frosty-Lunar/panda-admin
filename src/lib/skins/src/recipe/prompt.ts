import type { SkinArchetype, SkinRecipe } from './types';

import { getArchetypePreset } from './archetypes';
import { harmonizeBrandHex, wantsNeonBrief } from './color-utils';
import { slugifyId } from './compile';

interface PromptParseResult {
  archetype: SkinArchetype;
  colorPrimary: string;
  label: string;
  secondary?: string;
}

/** Keyword → archetype (order matters: first match wins on score). */
const ARCHETYPE_KEYWORDS: Array<{ archetype: SkinArchetype; words: string[] }> =
  [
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
        '桃花',
        '桃花缘',
        'blossom',
      ],
    },
    {
      archetype: 'cartoon',
      words: [
        '卡通',
        'cartoon',
        '手绘',
        '厚描边',
        '奶油',
        '软萌',
        'soft',
        '圆润',
      ],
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
      words: [
        '暗色',
        '夜间',
        '极客',
        'dark',
        'night',
        '赛博',
        'cyber',
        '朋克',
        '霓虹',
        'neon',
        'matrix',
        '黑客',
      ],
    },
    {
      archetype: 'enterprise',
      words: [
        '企业',
        '后台',
        'saas',
        'enterprise',
        '商务',
        '管理',
        '玻璃',
        'glass',
        '毛玻璃',
        'mui',
        'shadcn',
        'bootstrap',
        '飞书',
        'lark',
      ],
    },
  ];

/** Color name / description → hex (rough, offline). */
const COLOR_HINTS: Array<{ hex: string; words: string[] }> = [
  { hex: '#FF6B9D', words: ['粉', 'pink', '玫红', '桃红'] },
  { hex: '#5B8FF9', words: ['蓝', 'blue', '靛蓝', '天蓝'] },
  { hex: '#225555', words: ['青', 'teal', '墨绿', '深青'] },
  { hex: '#0D9488', words: ['青绿', '墨绿健康', 'medical green'] },
  { hex: '#1B4F72', words: ['深蓝', 'navy', '藏青'] },
  { hex: '#7C3AED', words: ['紫', 'violet', 'indigo', '靛'] },
  { hex: '#EA580C', words: ['橙', 'orange', '暖橙'] },
  { hex: '#16A34A', words: ['绿', 'green', '翠绿'] },
  { hex: '#E11D48', words: ['红', 'red', '正红'] },
  { hex: '#0891B2', words: ['青蓝', 'cyan', '湖蓝'] },
  // Soft admin teals first; pure neon only when 霓虹/neon keywords fire via allowNeon path
  { hex: '#22A6B3', words: ['青', 'teal', '青蓝', 'cyan'] },
  { hex: '#0EA5E9', words: ['霓虹青', '电光蓝', '赛博青', 'cyan neon'] },
  { hex: '#22C55E', words: ['荧光绿', '霓虹绿', 'matrix green'] },
];

const HEX_RE = /#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\b/g;

function scoreArchetype(prompt: string): SkinArchetype {
  const text = prompt.toLowerCase();
  let best: SkinArchetype = 'enterprise';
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

function extractColors(prompt: string): string[] {
  const found: string[] = [];
  const matches = prompt.matchAll(HEX_RE);
  for (const m of matches) {
    if (m[0]) found.push(m[0]);
  }
  const text = prompt.toLowerCase();
  for (const row of COLOR_HINTS) {
    if (row.words.some((w) => text.includes(w.toLowerCase()))) {
      found.push(row.hex);
    }
  }
  return [...new Set(found)];
}

/**
 * Offline prompt → recipe seed.
 * Not a full LLM — covers 毕设 factory keywords + Ant Design AI style prompts.
 * Surfaces come from archetype defaults so packs are soft-depth, not hue-only.
 */
function parseThemePrompt(prompt: string): PromptParseResult {
  const archetype = scoreArchetype(prompt);
  const preset = getArchetypePreset(archetype);
  const colors = extractColors(prompt);

  const archetypePrimary: Record<SkinArchetype, string> = {
    anime: '#FF6B9D',
    cartoon: '#225555',
    education: '#4F46E5',
    enterprise: '#1677FF',
    finance: '#1B4F72',
    medical: '#0D9488',
    night: '#38BDF8',
  };
  let colorPrimary = colors[0] || archetypePrimary[archetype];

  let secondary = colors[1];
  if (archetype === 'anime' && !secondary) {
    secondary = colors.find((c) => c !== colorPrimary) || '#5B8FF9';
  }
  if (archetype === 'anime' && colors.length >= 2) {
    const pink = colors.find((c) => /粉|pink/i.test(prompt) || c === '#FF6B9D');
    const blue = colors.find((c) => c === '#5B8FF9' || /蓝|blue/i.test(prompt));
    if (pink) colorPrimary = pink;
    if (blue) secondary = blue;
  }

  const label =
    prompt.length > 24
      ? `${preset.label} · 定制`
      : prompt.trim() || preset.label;

  return {
    archetype,
    colorPrimary,
    secondary,
    label,
  };
}

/**
 * Build a full SkinRecipe from natural language (offline heuristic).
 * Includes shell surfaces from archetype so compile ≠ 换主色.
 */
function recipeFromPrompt(
  prompt: string,
  options?: { id?: string; source?: 'ai' | 'recipe' },
): SkinRecipe {
  const parsed = parseThemePrompt(prompt);
  const id = slugifyId(
    options?.id || `${parsed.archetype}-${Date.now().toString(36)}`,
  );

  const preset = getArchetypePreset(parsed.archetype);
  const d = preset.seedDefaults;
  const heavy = preset.heavyChrome;

  return {
    id,
    label: parsed.label,
    prompt,
    archetype: parsed.archetype,
    source: options?.source ?? 'ai',
    description: `AI/启发式生成：${prompt}`,
    mode: parsed.archetype === 'night' ? 'dark' : 'light',
    secondary: parsed.secondary,
    seed: {
      colorPrimary: harmonizeBrandHex(parsed.colorPrimary, {
        allowNeon: wantsNeonBrief(prompt),
      }),
      colorInfo: parsed.secondary
        ? harmonizeBrandHex(parsed.secondary, {
            allowNeon: wantsNeonBrief(prompt),
          })
        : undefined,
      // Soft-depth surfaces — not primary alone
      colorBgBase: d.colorBgBase,
      colorBgContainer: d.colorBgContainer,
      colorBorder: heavy ? parsed.colorPrimary : d.colorTextBase,
      colorTextBase: d.colorTextBase,
      colorError: d.colorError,
      colorSuccess: d.colorSuccess,
      colorWarning: d.colorWarning,
      borderRadius: d.borderRadius,
      lineWidth: d.lineWidth,
      controlHeight: d.controlHeight,
      fontSize: d.fontSize,
    },
  };
}

export { parseThemePrompt, recipeFromPrompt };
export type { PromptParseResult };
