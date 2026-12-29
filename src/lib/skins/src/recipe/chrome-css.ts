import type { ResolvedSeed } from './expand';

/**
 * Generate soft-depth chrome CSS for a skin id.
 * Pattern lifted from skins/src/styles/soft.css:
 * - shell/paper/muted surfaces
 * - layout sidebar/header/main hard paint
 * - ant form focus without outline glow
 * - dropdown panels
 *
 * Scoped by html[data-skin='{id}'] so multiple packs can coexist.
 */
import {
  adjustLightness,
  hexToHslCssVar,
  isDarkHex,
  mixHex,
  withAlpha,
} from './color-utils';

interface ChromeCssOptions {
  /** Pin light shell (skip when dark night skins) */
  forceLight: boolean;
  /** Thick border / no-shadow cartoon personality */
  heavyChrome: boolean;
}

function expandChromeCss(
  skinId: string,
  resolved: ResolvedSeed,
  options: ChromeCssOptions,
): string {
  // Always emit soft-depth light chrome scoped with :not(.dark).
  // forceLight only means the pack pins light mode — chrome coverage is the same.
  // Night packs still get light hooks for when users toggle light + dark brand accents.
  const id = skinId;
  const shell = resolved.colorBgBase;
  const paper = resolved.colorBgContainer;
  const ink = resolved.colorTextBase;
  const primary = resolved.colorPrimary;
  const border = resolved.colorBorder;
  const muted = resolved.muted;
  const paperHover = resolved.paperHover;
  const error = resolved.colorError;
  const primaryActive = adjustLightness(primary, -0.08);
  const borderSoft = withAlpha(primary, 0.28);
  const r = resolved.borderRadius;
  const line = Math.max(1, resolved.lineWidth);
  const heavy = options.heavyChrome;

  const sel = `html[data-skin='${id}']:not(.dark)`;

  // soft.css-level coverage, parameterized
  return `/* Auto chrome for data-skin="${id}" — soft-depth (layout + form) */
${sel},
${sel}.light,
${sel} .light,
${sel} .dark,
${sel} .light[data-theme='custom'],
${sel} .light[data-theme='default'],
${sel} header.light,
${sel} aside.light {
  color-scheme: light;
}

/* page shell */
${sel} body {
  color: ${ink};
  background: ${shell} !important;
}
${sel} #app {
  min-height: 100%;
  background: ${shell} !important;
}

/* 1) sidebar */
${sel} .panda-layout-sidebar,
${sel} aside,
${sel} aside.light,
${sel} aside.dark,
${sel} aside .bg-sidebar,
${sel} .bg-sidebar,
${sel} .bg-sidebar.light,
${sel} .bg-sidebar.dark {
  color: ${ink} !important;
  background-color: ${shell} !important;
  border-inline-end-color: ${borderSoft} !important;
}
${sel} .bg-sidebar-deep {
  background-color: ${mixHex(shell, ink, 0.08)} !important;
}

/* 2) header */
${sel} .panda-layout-header,
${sel} header,
${sel} header.light,
${sel} header.dark,
${sel} header.bg-header,
${sel} .bg-header,
${sel} .bg-header.light,
${sel} .bg-header.dark {
  color: ${ink} !important;
  background-color: ${shell} !important;
  border-block-end-color: ${borderSoft} !important;
}

/* 3) main + tabbar */
${sel} .bg-background,
${sel} .bg-background-deep,
${sel} main,
${sel} main.bg-background-deep,
${sel} #__panda_main_content,
${sel} [class*='layout-tabbar'],
${sel} .border-border {
  background-color: ${shell} !important;
  color: ${ink};
}

/* cards / panels — shell face, border separates */
${sel} .bg-card,
${sel} .bg-popover,
${sel} [class*='panda-card'],
${sel} .rounded-lg.border,
${sel} .border.bg-card {
  color: ${ink} !important;
  background-color: ${shell} !important;
  border-color: ${borderSoft} !important;
  ${heavy ? `border-width: ${line}px;` : ''}
  border-radius: ${r}px !important;
}

/* menu items — Panda menu-ui uses --menu-item-* (see soft.css) */
${sel} .bg-sidebar,
${sel} .panda-layout-sidebar,
${sel} .panda-menu,
${sel} .panda-menu.is-light,
${sel} .panda-menu.is-dark,
${sel} aside .panda-menu {
  --menu: ${hexToHslCssVar(shell)};
  --menu-background-color: ${hexToHslCssVar(shell)}; /* HSL components for hsl(var()) */
  --menu-item-color: ${ink};
  --menu-item-background-color: transparent;
  --menu-item-radius: ${Math.max(6, Math.round(r * 0.65))}px;
  --menu-item-active-color: ${primary};
  --menu-item-active-background-color: ${withAlpha(primary, 0.12)};
  --menu-item-hover-color: ${primary};
  --menu-item-hover-background-color: ${withAlpha(primary, 0.08)};
  --menu-submenu-background-color: ${shell};
  --menu-submenu-hover-color: ${primary};
  --menu-submenu-hover-background-color: ${withAlpha(primary, 0.08)};
  --menu-submenu-active-color: ${primary};
  --menu-submenu-active-background-color: transparent;
  --menu-submenu-opened-background-color: ${mixHex(shell, primary, 0.04)};
  color: ${ink} !important;
  background: ${shell} !important;
  background-color: ${shell} !important;
}

/* nested lists stay transparent so shell shows through empty areas */
${sel} .bg-sidebar ul,
${sel} .panda-menu ul,
${sel} .panda-sub-menu > .panda-menu {
  background: transparent !important;
}

/* logo strip / sidebar header */
${sel} .bg-sidebar .flex.items-center,
${sel} aside .panda-layout-sidebar > div:first-child,
${sel} .panda-layout-sidebar .h-\\[50px\\],
${sel} .panda-layout-sidebar [class*='logo'] {
  color: ${ink} !important;
  background-color: ${shell} !important;
}

/* hard paint menu item text (beat cached is-light defaults) */
${sel} .panda-menu .panda-menu-item,
${sel} .panda-menu .panda-sub-menu-content,
${sel} .panda-menu__title,
${sel} .panda-menu span {
  color: inherit;
}
${sel} .panda-menu .is-active > .panda-menu-item,
${sel} .panda-menu .panda-menu-item.is-active,
${sel} .panda-menu .is-active > .panda-sub-menu-content {
  color: ${primary} !important;
  background: ${withAlpha(primary, 0.12)} !important;
  border-radius: ${Math.max(6, Math.round(r * 0.65))}px;
}
${sel} .panda-menu .panda-menu-item:hover,
${sel} .panda-menu .panda-sub-menu-content:hover {
  color: ${primary} !important;
  background: ${withAlpha(primary, 0.08)} !important;
}

${sel} .bg-accent,
${sel} [data-state='open'].bg-accent {
  background-color: ${withAlpha(primary, 0.08)} !important;
  color: ${primary} !important;
}

/* —— antd controls (soft focus strategy) —— */
${sel} .ant-btn {
  border-radius: ${r}px !important;
}
${sel} .ant-btn-primary {
  box-shadow: none !important;
}

${sel} .ant-input,
${sel} .ant-input-affix-wrapper,
${sel} .ant-input-number,
${sel} .ant-input-number-input,
${sel} .ant-select .ant-select-selector,
${sel} .ant-picker {
  color: ${ink} !important;
  background-color: ${paper} !important;
  border-color: ${border} !important;
  border-width: ${line}px !important;
  border-radius: ${r}px !important;
  box-shadow: none !important;
}

${sel} .ant-input::placeholder,
${sel} .ant-input-number-input::placeholder {
  color: ${mixHex(ink, shell, 0.5)} !important;
}

/* hover */
${sel} .ant-input:hover,
${sel} .ant-input-affix-wrapper:not(.ant-input-affix-wrapper-disabled):hover,
${sel} .ant-input-number:hover,
${sel} .ant-select:not(.ant-select-disabled):hover .ant-select-selector,
${sel} .ant-picker:hover {
  background-color: ${paperHover} !important;
  border-color: ${primary} !important;
}

/* focus — no outer glow (FormItem overflow clips to square) */
${sel} .ant-input:focus,
${sel} .ant-input-focused,
${sel} .ant-input-affix-wrapper-focused,
${sel} .ant-input-number-focused,
${sel} .ant-select-focused .ant-select-selector,
${sel} .ant-select-open .ant-select-selector,
${sel} .ant-picker-focused {
  outline: none !important;
  background-color: ${paper} !important;
  border-color: ${primaryActive} !important;
  border-radius: ${r}px !important;
  box-shadow: none !important;
}

${sel} .ant-input-affix-wrapper-focused .ant-input,
${sel} .ant-input-affix-wrapper:hover .ant-input {
  background: transparent !important;
  box-shadow: none !important;
}

/* validation */
${sel} .form-valid-error .ant-input,
${sel} .form-valid-error .ant-input-affix-wrapper,
${sel} .form-valid-error .ant-input-number,
${sel} .form-valid-error .ant-select .ant-select-selector,
${sel} .form-valid-error .ant-picker,
${sel} .ant-input-status-error,
${sel} .ant-input-affix-wrapper-status-error,
${sel} .ant-input-number-status-error,
${sel} .ant-select-status-error .ant-select-selector,
${sel} .ant-picker-status-error,
${sel} .border-destructive {
  border-color: ${error} !important;
}

${sel} .form-valid-error .ant-input:focus,
${sel} .form-valid-error .ant-input-affix-wrapper-focused,
${sel} .ant-input-status-error:focus,
${sel} .ant-input-affix-wrapper-status-error-focused {
  outline: none !important;
  border-color: ${error} !important;
  box-shadow: none !important;
}

/* disabled */
${sel} .ant-input-disabled,
${sel} .ant-input[disabled],
${sel} .ant-input-affix-wrapper-disabled,
${sel} .ant-input-number-disabled {
  color: ${mixHex(ink, shell, 0.45)} !important;
  background-color: ${muted} !important;
  border-color: ${mixHex(border, shell, 0.4)} !important;
  opacity: 1;
}

${sel} .ant-select-arrow,
${sel} .ant-select-clear {
  color: ${ink};
}

/* dropdown panels (teleport) */
${sel} .ant-select-dropdown,
${sel} .ant-cascader-dropdown,
${sel} .ant-dropdown .ant-dropdown-menu,
${sel} .ant-picker-dropdown .ant-picker-panel-container {
  background: ${paper} !important;
  border: ${line}px solid ${border} !important;
  border-radius: ${r}px !important;
  box-shadow: ${heavy ? 'none' : '0 6px 16px rgb(0 0 0 / 8%)'} !important;
}

${sel} .ant-select-item,
${sel} .ant-cascader-menu-item,
${sel} .ant-dropdown-menu-item {
  color: ${ink};
  border-radius: ${Math.max(6, Math.round(r * 0.65))}px;
}

${sel} .ant-select-item-option-active:not(.ant-select-item-option-disabled),
${sel} .ant-cascader-menu-item-active:not(.ant-cascader-menu-item-disabled),
${sel} .ant-dropdown-menu-item:hover {
  background: ${withAlpha(primary, 0.08)} !important;
}

${sel} .ant-select-item-option-selected:not(.ant-select-item-option-disabled) {
  font-weight: 600;
  color: ${primary} !important;
  background: ${mixHex(primary, paper, 0.72)} !important;
}

/* modal / drawer */
${sel} .ant-modal-content,
${sel} .ant-drawer-content {
  color: ${ink};
  background: ${paper} !important;
  border-radius: ${r}px !important;
  ${heavy ? 'box-shadow: none !important;' : ''}
}
${sel} .ant-modal-header,
${sel} .ant-drawer-header {
  color: ${ink};
  background: ${paper} !important;
  border-bottom-color: ${borderSoft} !important;
}

/* table (antd) */
${sel} .ant-table,
${sel} .ant-table-wrapper .ant-table {
  color: ${ink};
  background: ${shell} !important;
  border-radius: ${r}px;
}
${sel} .ant-table-thead > tr > th {
  color: ${ink} !important;
  background: ${muted} !important;
  border-bottom-color: ${borderSoft} !important;
}
${sel} .ant-table-tbody > tr > td {
  border-bottom-color: ${borderSoft} !important;
}
${sel} .ant-table-tbody > tr.ant-table-row:hover > td {
  background: ${withAlpha(primary, 0.08)} !important;
}

/* card / tag / monitor panels */
${sel} .ant-card,
${sel} .ant-card-body,
${sel} .ant-card-head,
${sel} .ant-pro-card {
  color: ${ink} !important;
  background: ${shell} !important;
  border-color: ${borderSoft} !important;
  border-radius: ${r}px !important;
  ${heavy ? `border-width: ${line}px; box-shadow: none !important;` : ''}
}
${sel} .ant-card-head {
  border-bottom-color: ${borderSoft} !important;
  min-height: 48px;
}
${sel} .ant-card-head-title,
${sel} .ant-card-extra {
  color: ${ink} !important;
}
${sel} .ant-tag {
  border-radius: ${Math.max(6, Math.round(r * 0.65))}px;
}

/* Descriptions (cache/system info panels) */
${sel} .ant-descriptions,
${sel} .ant-descriptions-view,
${sel} .ant-descriptions-row > th,
${sel} .ant-descriptions-row > td,
${sel} .ant-descriptions-item-label,
${sel} .ant-descriptions-item-content {
  color: ${ink} !important;
  background: ${shell} !important;
  border-color: ${borderSoft} !important;
}
${sel} .ant-descriptions-bordered .ant-descriptions-item-label {
  background: ${muted} !important;
  color: ${mixHex(ink, shell, 0.15)} !important;
}
${sel} .ant-descriptions-bordered .ant-descriptions-item-content {
  background: ${paper} !important;
}

/* Progress / Statistic (metric dashboards) */
${sel} .ant-progress .ant-progress-text {
  color: ${ink} !important;
}
${sel} .ant-statistic-title {
  color: ${mixHex(ink, shell, 0.3)} !important;
}
${sel} .ant-statistic-content {
  color: ${ink} !important;
}

/* Alert / Empty / Drawer */
${sel} .ant-alert {
  border-radius: ${r}px !important;
  border-width: ${line}px !important;
}
${sel} .ant-empty-description {
  color: ${mixHex(ink, shell, 0.35)} !important;
}
${sel} .ant-drawer-content,
${sel} .ant-drawer-header,
${sel} .ant-drawer-body {
  color: ${ink} !important;
  background: ${paper} !important;
}
${sel} .ant-drawer-header {
  border-bottom-color: ${borderSoft} !important;
}
${sel} .ant-drawer-title,
${sel} .ant-drawer-close {
  color: ${ink} !important;
}

/* semantic utility surfaces used by monitor pages */
${sel} .bg-card {
  background-color: ${shell} !important;
  color: ${ink};
}
${sel} .bg-muted {
  background-color: ${muted} !important;
}
${sel} .text-foreground {
  color: ${ink} !important;
}
${sel} .text-secondary-foreground {
  color: ${mixHex(ink, shell, 0.35)} !important;
}
${sel} .border-border {
  border-color: ${borderSoft} !important;
}

/* tabs */
${sel} .ant-tabs .ant-tabs-tab-btn {
  color: ${mixHex(ink, shell, 0.25)};
}
${sel} .ant-tabs .ant-tabs-tab-active .ant-tabs-tab-btn {
  color: ${primary} !important;
}
${sel} .ant-tabs .ant-tabs-ink-bar {
  background: ${primary} !important;
}

/* pagination */
${sel} .ant-pagination .ant-pagination-item-active {
  background: ${withAlpha(primary, 0.12)} !important;
  border-color: ${primary} !important;
}
${sel} .ant-pagination .ant-pagination-item-active a {
  color: ${primary} !important;
}

/* —— dark mode: brand accents only (no light surface paint) —— */
${expandDarkBrandChrome(id, resolved, options)}
`;
}

/**
 * Lift dark seed primaries so active menu / accents stay readable on dark chrome.
 */
function brandAccentForDark(primary: string): string {
  return isDarkHex(primary) ? adjustLightness(primary, 0.28) : primary;
}

/**
 * Dark-mode brand accents only — never paint light surfaces.
 * Every shipped skin gets this so dark toggle always has brand chrome.
 */
function expandDarkBrandChrome(
  skinId: string,
  resolved: ResolvedSeed,
  _options: ChromeCssOptions,
): string {
  const seed = resolved.colorPrimary;
  const primary = brandAccentForDark(seed);
  const r = Math.max(6, Math.round(resolved.borderRadius * 0.65));
  const dark = `html[data-skin='${skinId}'].dark`;
  // Night seeds keep their own shell/paper; light seeds use cool neutrals in dark mode
  // (never paste light cream surfaces into dark).
  const nightSkin = isDarkHex(resolved.colorBgBase);
  const darkShell = nightSkin ? resolved.colorBgBase : 'rgb(22 24 28)';
  let darkPaper = 'rgb(28 31 36)';
  let darkInk = 'rgb(255 255 255 / 88%)';
  if (nightSkin) {
    darkPaper = isDarkHex(resolved.colorBgContainer)
      ? resolved.colorBgContainer
      : mixHex(resolved.colorBgBase, primary, 0.06);
    darkInk = isDarkHex(resolved.colorTextBase)
      ? primary
      : resolved.colorTextBase;
  }
  const darkMuted = nightSkin
    ? mixHex(darkPaper, primary, 0.1)
    : 'rgb(36 40 46)';
  const darkMutedInk = nightSkin
    ? withAlpha(darkInk, 0.55)
    : 'rgb(255 255 255 / 55%)';
  const darkBorder = withAlpha(primary, 0.28);
  const panelRadius = nightSkin
    ? Math.max(0, Math.round(resolved.borderRadius))
    : r;
  return `
${dark} {
  /* keep brand primary on dark shell (lightened when seed is deep) */
  --primary: ${hexToHslCssVar(primary)};
  --ring: ${hexToHslCssVar(primary)};
  color-scheme: dark;
}
${dark} .panda-menu,
${dark} .bg-sidebar .panda-menu {
  --menu-item-active-color: ${primary};
  --menu-item-active-background-color: ${withAlpha(primary, 0.2)};
  --menu-item-hover-color: ${primary};
  --menu-item-hover-background-color: ${withAlpha(primary, 0.12)};
  --menu-submenu-hover-color: ${primary};
  --menu-submenu-active-color: ${primary};
  --menu-item-radius: ${r}px;
}
${dark} .panda-menu .panda-menu-item.is-active,
${dark} .panda-menu .is-active > .panda-menu-item,
${dark} .panda-menu .is-active > .panda-sub-menu-content {
  color: ${primary} !important;
  background: ${withAlpha(primary, 0.2)} !important;
  border-radius: ${r}px;
}
${dark} .panda-menu .panda-menu-item:hover,
${dark} .panda-menu .panda-sub-menu-content:hover {
  color: ${primary} !important;
  background: ${withAlpha(primary, 0.12)} !important;
}
${dark} .ant-btn-primary {
  box-shadow: none !important;
}

/* monitor / dashboard panels in dark (Card, Descriptions, metric tiles) */
${dark} .ant-card,
${dark} .ant-card-body,
${dark} .ant-card-head,
${dark} .ant-pro-card {
  color: ${darkInk} !important;
  background: ${darkPaper} !important;
  border-color: ${darkBorder} !important;
  border-radius: ${panelRadius}px !important;
  box-shadow: none !important;
}
${dark} .ant-card-head {
  border-bottom-color: ${darkBorder} !important;
}
${dark} .ant-card-head-title,
${dark} .ant-card-extra {
  color: ${darkInk} !important;
}
${dark} .ant-descriptions,
${dark} .ant-descriptions-view,
${dark} .ant-descriptions-row > th,
${dark} .ant-descriptions-row > td,
${dark} .ant-descriptions-item-label,
${dark} .ant-descriptions-item-content {
  color: ${darkInk} !important;
  background: ${darkPaper} !important;
  border-color: ${darkBorder} !important;
}
${dark} .ant-descriptions-bordered .ant-descriptions-item-label {
  color: ${darkMutedInk} !important;
  background: ${darkMuted} !important;
}
${dark} .ant-descriptions-bordered .ant-descriptions-item-content {
  background: ${darkShell} !important;
}
${dark} .ant-progress .ant-progress-text {
  color: ${darkInk} !important;
}
${dark} .ant-statistic-title {
  color: ${darkMutedInk} !important;
}
${dark} .ant-statistic-content {
  color: ${darkInk} !important;
}
${dark} .ant-empty-description {
  color: ${darkMutedInk} !important;
}
${dark} .ant-drawer-content,
${dark} .ant-drawer-header,
${dark} .ant-drawer-body {
  color: ${darkInk} !important;
  background: ${darkPaper} !important;
}
${dark} .ant-drawer-header {
  border-bottom-color: ${darkBorder} !important;
}
${dark} .ant-drawer-title,
${dark} .ant-drawer-close {
  color: ${darkInk} !important;
}
${dark} .ant-table,
${dark} .ant-table-container,
${dark} .ant-table-content,
${dark} .ant-table-tbody > tr > td {
  color: ${darkInk} !important;
  background: ${darkShell} !important;
  border-color: ${darkBorder} !important;
}
${dark} .ant-table-thead > tr > th {
  color: ${darkInk} !important;
  background: ${darkMuted} !important;
  border-color: ${darkBorder} !important;
}
${dark} .ant-table-tbody > tr.ant-table-row:hover > td {
  background: ${withAlpha(primary, 0.1)} !important;
}
${dark} .bg-card,
${dark} .rounded-xl.border.bg-card,
${dark} .rounded-xl.border.border-border.bg-card {
  background-color: ${darkPaper} !important;
  color: ${darkInk} !important;
  border-color: ${darkBorder} !important;
  border-radius: ${panelRadius}px !important;
}
${dark} .bg-muted {
  background-color: ${darkMuted} !important;
}
${dark} .border-border {
  border-color: ${darkBorder} !important;
}
${dark} .text-foreground {
  color: ${darkInk} !important;
}
${dark} .text-secondary-foreground {
  color: ${darkMutedInk} !important;
}
`;
}

export { expandChromeCss };
export type { ChromeCssOptions };
