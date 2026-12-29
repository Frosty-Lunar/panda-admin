---
name: panda-skin-lab
description: Generate Panda soft-depth skins from natural-language style prompts, Ant Design AI theme JSON, or an OpenAI-compatible LLM in the DEV skin lab. Prefer restrained cohesive palettes (not neon-on-black AI defaults). Use when the user asks to create/import a skin/theme, configure lab AI provider, paste ant.design AI tokens, preview a style, or ship a recipe into src/lib/skins without customer menus.
---

# Panda Skin Lab

Turn a **style prompt**, **Ant Design AI theme JSON**, or **OpenAI-compatible LLM** into a full soft-depth `SkinPack` for PandaAdmin. Customers never see this — DEV lab + code-only ship path.

Also borrow **restraint** from frontend-design thinking: one deliberate mood, quiet surfaces, no “laser brand on pure black/white”.

## Skill placement

| Location | Purpose |
| --- | --- |
| **`$CODEX_HOME/skills/panda-skin-lab/`** | Personal Codex skill (auto-discovered). |
| `src/lib/skins/docs/panda-skin-lab.md` | Tracked team docs. |
| `PandaAdmin/.agents/` / `.codex/` | Gitignored — local mirror only. |

Do **not** put API keys in this file.

## When to use

- Paste JSON from https://ant.design 「AI 生成主题」
- “做一套赛博朋克 / 医疗 / 玻璃 / 桃花源皮肤”
- Permanent recipe under `src/lib/skins` or DEV preview only
- Configure OpenAI-compatible lab provider

## Do NOT

- Customer menu entry for lab / AI
- Hue-only packs (primary alone)
- Commit screenshots or API keys
- Embed React AI ThemeEditor
- Ship **harsh contrast defaults**: pure `#000` + pure `#FFF` fields + acid accent (`#00FFFF` / `#39FF14` / electric pink) unless user **explicitly** wants 霓虹 / neon / matrix

---

## Palette craft (read this before picking hex)

Inspired by frontend-design **restraint**: spend boldness once; keep the shell quiet.

### Anti-patterns (AI-slop admin themes)

1. Near-black page + **white** Input/Select/DatePicker + single **acid** primary
2. Pure `#1677FF` on cream with no surface personality (hue-only)
3. Success/warning/error as pure traffic-light stock when mood wants soft pastels
4. Dark mode with pure `#FFFFFF` text and pure `#000000` layout

The user’s screenshot of dark lab with white controls + neon cyan is exactly anti-pattern #1 — **fix before shipping**.

### Soft-depth admin rules

| Role | Light | Dark |
| --- | --- | --- |
| Layout bg | Soft gray / warm paper `#F5F7FA` / `#F7F0E6` | Lifted ink `#0B0F14`–`#12161E` (not `#000`) |
| Container / form | Near-white with slight tint | Charcoal panel `#151A22`–`#1B2230` (**not** pure white) |
| Text | `#1F2933` family | `#E6EAF0` (not pure white) |
| Primary | **S ≈ 45–70%**, mid L — readable, not laser | Same; slightly deeper if page is dark |
| Semantic | Related, slightly muted | Same hue family as mood |

### Brand chroma

- Default: run colors through soft-depth harmony (`harmonizeBrandHex` in code; mentally do the same when hand-picking).
- Cap saturation unless brief says **霓虹 / neon / 荧光 / matrix**.
- Night / cyber without “霓虹”: deep navy-teal surfaces + restrained cyan (`#38BDF8` / `#22A6B3`), **not** `#00FFFF` on white fields.
- Peach / blossom: warm paper + muted brown-gold primary, not candy pink vs pure white only.

### Self-critique before ship (must pass)

- [ ] Primary does **not** look like a highlighter on the page
- [ ] Dark: form controls are **elevated dark panels**, not light-mode white islands
- [ ] Text on layout and on containers both readable (WCAG-ish), without pure black/white only
- [ ] Success / warning / error don’t scream louder than primary
- [ ] Soft-depth chrome still present (Layout / Input / Select / Table / Modal / Drawer / Menu / Card)
- [ ] `forceLight === false`
- [ ] Drawer / dialog readable; charts via `getActiveSkin()` / `resolveSkinDashboard`

If any box fails, **desaturate primary, lift dark surfaces, retint containers** — don’t just swap hue.

---

## Pipeline

```
prompt | Ant Design AI JSON | OpenAI-compatible chat/completions
  → recipeFromPrompt / recipeFromAntdAiTheme
      (harmonizeBrandHex + harmonizeSurfaceHex)
  → compileSkinRecipe  (chromeCss + components + cssVars)
  → DEV preview (session) OR permanent recipe + from-recipes
  → VITE_APP_SKIN + bump VITE_APP_NAMESPACE
```

Code already softens oversaturated AI/offline brands unless `wantsNeonBrief(prompt)`.

## DEV lab

- URL: `http://localhost:5999/_dev/skin-lab`
- **No login**, no BasicLayout — bare component showcase
- Single **主题** name (id = `slugifyId(主题)`)
- Tabs: 风格（本地） / AI JSON / LLM / 内置
- 供应商 Key: `localStorage` `panda-dev-skin-lab-ai-provider` only · 生成在「风格」对话

### LLM system intent

Model is instructed for **muted cohesive admin palettes**, not neon posters. Lab still post-processes with `harmonizeBrandHex`.

## Permanent ship

1. Copy recipe TS from lab or agent emit `src/lib/skins/src/recipes/{id}.ts`
2. Register in `from-recipes.ts`
3. `VITE_APP_SKIN` + bump `VITE_APP_NAMESPACE`
4. Vitest + hard refresh

## Key files

| Path | Role |
| --- | --- |
| `src/views/_dev/skin-lab.vue` | Lab UI |
| `src/views/_dev/skin-lab-ai-provider.ts` | OpenAI-compatible client + palette system prompt |
| `src/lib/skins/src/recipe/color-utils.ts` | `harmonizeBrandHex` / `harmonizeSurfaceHex` |
| `src/lib/skins/src/recipe/from-antd-ai.ts` | AI JSON → recipe (+ harmony) |
| `src/lib/skins/src/recipe/prompt.ts` | Offline prompt (+ harmony) |
| `src/lib/skins/src/recipe/compile.ts` | recipe → SkinPack |
| `src/active-skin.ts` | Session preview |
| `src/lib/skins/docs/panda-skin-lab.md` | Tracked docs mirror |

## Agent workflow (high quality)

1. Name the mood in one sentence (material / audience / energy).
2. Pick **4–6 hex** roles (bg, container, text, primary, success, warning) before coding.
3. Critique against anti-patterns above.
4. Compile soft-depth pack; open lab showcase **and** `/system/role` form/drawer.
5. If contrast still “吵”: lower primary S, darken/lift containers, re-preview.
