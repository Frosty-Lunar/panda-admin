/**
 * SkinRecipe — intermediate format for AI / human theme generation.
 *
 * Pipeline:
 *   prompt | Ant Design AI tokens | hand JSON
 *        → SkinRecipe
 *        → compileSkinRecipe()
 *        → SkinPack (preferences + antd + dashboard + cssVars)
 *        → VITE_APP_SKIN
 *
 * Mirrors Ant Design Design Token seed fields so exports from
 * https://ant.design 「AI 生成主题」 can map in with little friction.
 */

/** Visual archetype — drives density, radius, surfaces, shadows, layout. */
type SkinArchetype =
  | 'anime'
  | 'cartoon'
  | 'education'
  | 'enterprise'
  | 'finance'
  | 'medical'
  | 'night';

/**
 * Seed tokens (Ant Design style). Hex preferred for AI output;
 * compiler expands to Map/Alias + CSS vars + preferences HSL.
 */
interface SkinRecipeSeed {
  /** Large control radius in px */
  borderRadius?: number;
  /** Background base surface, e.g. #F5E8C0 */
  colorBgBase?: string;
  /** Container / card surface */
  colorBgContainer?: string;
  /** Border / ink line */
  colorBorder?: string;
  /** Destructive / error */
  colorError?: string;
  /** Info accent (often secondary brand) */
  colorInfo?: string;
  /** Brand primary — required for a usable recipe */
  colorPrimary: string;
  /** Success */
  colorSuccess?: string;
  /** Body text */
  colorTextBase?: string;
  /** Warning */
  colorWarning?: string;
  /** Default control height */
  controlHeight?: number;
  /** Base font size */
  fontSize?: number;
  /** Border width (cartoon uses 2) */
  lineWidth?: number;
}

interface SkinRecipeLayout {
  compact?: boolean;
  contentCompact?: 'compact' | 'wide';
  layout?:
    | 'header-mixed-nav'
    | 'header-nav'
    | 'header-sidebar-nav'
    | 'mixed-nav'
    | 'sidebar-mixed-nav'
    | 'sidebar-nav';
  sidebarWidth?: number;
  tabbarHeight?: number;
  tabbarStyle?: 'brisk' | 'card' | 'chrome' | 'plain';
}

/**
 * Portable recipe document. Drop JSON under src/lib/skins/recipes/
 * or pass through compileSkinRecipe / skin:generate CLI.
 */
interface SkinRecipe {
  /**
   * Archetype template. Defaults inferred from prompt keywords or `enterprise`.
   * Controls layout presets + token expansion personality (not just hue).
   */
  archetype?: SkinArchetype;
  /** Free-text description (delivery notes / AI rationale). */
  description?: string;
  /** Stable id → VITE_APP_SKIN value (kebab-case recommended). */
  id: string;
  /** Display label. */
  label: string;
  /** Optional layout overrides on top of archetype defaults. */
  layout?: SkinRecipeLayout;
  /**
   * Theme mode hint. Pastel archetypes force light regardless.
   * `auto` follows OS; all shipped skins support dark.
   */
  mode?: 'auto' | 'dark' | 'light';
  /** Original natural-language prompt (traceability). */
  prompt?: string;
  /** Secondary brand color (charts / info). */
  secondary?: string;
  /** Ant Design–style seed tokens. */
  seed: SkinRecipeSeed;
  /**
   * Provenance: `ai` when produced by LLM / Ant Design AI,
   * `recipe` for hand-authored JSON, `builtin` reserved.
   */
  source?: 'ai' | 'recipe';
}

export type { SkinArchetype, SkinRecipe, SkinRecipeLayout, SkinRecipeSeed };
