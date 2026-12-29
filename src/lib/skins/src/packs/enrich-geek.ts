import type { SkinPack } from '../types';

/**
 * Official geek uses antd-style classNames (neon border / inset glow).
 * Append matrix dark shell + glow chrome on top of the night recipe pack.
 */
function buildGeekNeonChrome(): string {
  const root = `html[data-skin='geek']`;
  const dark = `${root}.dark`;
  const light = `${root}:not(.dark)`;
  const p = '#39FF14';
  const shell = '#030603';
  const paper = '#051105';
  const glow = `0 0 3px ${p}, inset 0 0 10px color-mix(in srgb, ${p} 45%, transparent)`;

  return `
/* —— geek neon (Ant Design 极客 classNames → CSS) —— */
${root},
${dark} {
  --radius: 0px !important;
}

/* dark: keep matrix shell (do not rely on cold default greys alone) */
${dark} {
  --background: 150 50% 2%;
  --background-deep: 150 50% 2%;
  --card: 150 43% 3%;
  --card-foreground: 111 100% 54%;
  --popover: 150 43% 3%;
  --popover-foreground: 111 100% 54%;
  --foreground: 111 100% 54%;
  --muted: 150 30% 8%;
  --muted-foreground: 111 70% 48%;
  --secondary: 150 35% 8%;
  --secondary-foreground: 111 100% 54%;
  --accent: 150 40% 10%;
  --accent-foreground: 111 100% 54%;
  --heavy: 150 30% 10%;
  --heavy-foreground: 111 100% 54%;
  --sidebar: 150 50% 2%;
  --sidebar-deep: 150 45% 3%;
  --menu: 150 50% 2%;
  --header: 150 45% 3%;
  --border: 111 100% 35%;
  --input: 111 100% 40%;
  --input-background: 150 40% 4%;
  --primary: 111 100% 54%;
  --primary-foreground: 150 50% 2%;
  --ring: 111 100% 54%;
  --destructive: 0 85% 65%;
  --success: 111 100% 54%;
  --warning: 54 96% 53%;
  color-scheme: dark;
}

${dark} body,
${dark} #app {
  color: ${p} !important;
  background: ${shell} !important;
  text-shadow: 0 0 5px color-mix(in srgb, currentColor 50%, transparent);
}

${light} body,
${light} #app {
  text-shadow: 0 0 5px color-mix(in srgb, currentColor 50%, transparent);
}

${dark} .panda-layout-sidebar,
${dark} aside,
${dark} .bg-sidebar,
${dark} .panda-layout-header,
${dark} header,
${dark} .bg-header,
${dark} main,
${dark} .bg-background,
${dark} .bg-background-deep,
${dark} #__panda_main_content,
${dark} [class*='layout-tabbar'] {
  color: ${p} !important;
  background-color: ${shell} !important;
  border-color: color-mix(in srgb, ${p} 35%, transparent) !important;
}

${dark} .bg-sidebar-deep {
  background-color: ${paper} !important;
}

/* square corners */
${root} .ant-btn,
${root} .ant-input,
${root} .ant-input-affix-wrapper,
${root} .ant-input-number,
${root} .ant-select,
${root} .ant-select-selector,
${root} .ant-picker,
${root} .ant-picker-range,
${root} .ant-card,
${root} .ant-modal-content,
${root} .ant-dropdown-menu,
${root} .ant-select-dropdown,
${dark} .ant-btn,
${dark} .ant-input,
${dark} .ant-input-affix-wrapper,
${dark} .ant-input-number,
${dark} .ant-select,
${dark} .ant-select-selector,
${dark} .ant-picker,
${dark} .ant-picker-range,
${dark} .ant-card,
${dark} .ant-modal-content {
  border-radius: 0 !important;
}

/* form labels (search toolbar) */
${root} .ant-form-item-label > label,
${root} .ant-form-item-label > label > span,
${dark} .ant-form-item-label > label,
${dark} .ant-form-item-label > label > span {
  color: ${p} !important;
  text-shadow: none !important;
}

/* buttons */
${root} .ant-btn,
${dark} .ant-btn {
  border-width: 2px !important;
  border-color: ${p} !important;
  box-shadow: none !important;
  text-shadow: none !important;
}
${root} .ant-btn-default,
${root} .ant-btn-dashed,
${root} .ant-btn-variant-outlined,
${dark} .ant-btn-default,
${dark} .ant-btn-dashed,
${dark} .ant-btn-variant-outlined {
  color: ${p} !important;
  background: ${paper} !important;
  border-color: ${p} !important;
}
${root} .ant-btn-default:hover,
${root} .ant-btn-variant-outlined:not(.ant-btn-primary):hover,
${dark} .ant-btn-default:hover,
${dark} .ant-btn-variant-outlined:not(.ant-btn-primary):hover {
  color: ${shell} !important;
  background: #7CFF6B !important;
  border-color: #7CFF6B !important;
}
${root} .ant-btn-primary,
${root} .ant-btn-variant-solid,
${dark} .ant-btn-primary,
${dark} .ant-btn-variant-solid {
  color: ${shell} !important;
  font-weight: 700 !important;
  border: none !important;
  background: ${p} !important;
  box-shadow: 0 0 5px ${p} !important;
  text-shadow: none !important;
}
${root} .ant-btn-primary:hover,
${root} .ant-btn-variant-solid:hover,
${dark} .ant-btn-primary:hover,
${dark} .ant-btn-variant-solid:hover {
  color: ${shell} !important;
  background: #7CFF6B !important;
}

/* link / text / icon-only link — no neon frame (was empty green boxes) */
${root} .ant-btn-link,
${root} .ant-btn-text,
${root} .ant-btn-variant-link,
${root} .ant-btn-variant-text,
${dark} .ant-btn-link,
${dark} .ant-btn-text,
${dark} .ant-btn-variant-link,
${dark} .ant-btn-variant-text {
  color: ${p} !important;
  background: transparent !important;
  border: none !important;
  border-width: 0 !important;
  box-shadow: none !important;
}
${root} .ant-btn-link:hover,
${root} .ant-btn-text:hover,
${root} .ant-btn-variant-link:hover,
${root} .ant-btn-variant-text:hover,
${dark} .ant-btn-link:hover,
${dark} .ant-btn-text:hover,
${dark} .ant-btn-variant-link:hover,
${dark} .ant-btn-variant-text:hover {
  color: #7CFF6B !important;
  background: rgba(57, 255, 20, 0.12) !important;
  border: none !important;
}
${root} .ant-btn-link.ant-btn-dangerous,
${root} .ant-btn-dangerous.ant-btn-variant-link,
${dark} .ant-btn-link.ant-btn-dangerous,
${dark} .ant-btn-dangerous.ant-btn-variant-link {
  color: #FF4D4F !important;
  border: none !important;
  background: transparent !important;
}
${root} .ant-btn-link.ant-btn-dangerous:hover,
${dark} .ant-btn-link.ant-btn-dangerous:hover {
  color: #FF7875 !important;
  background: rgba(255, 77, 79, 0.12) !important;
}

/* icon buttons — keep icon visible */
${root} .ant-btn .ant-btn-icon,
${dark} .ant-btn .ant-btn-icon {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  line-height: 0;
}
${root} .ant-btn .iconify,
${root} .ant-btn .anticon,
${dark} .ant-btn .iconify,
${dark} .ant-btn .anticon {
  display: inline-block !important;
  width: 1em !important;
  height: 1em !important;
  color: inherit !important;
  vertical-align: -0.125em;
}

/*
 * Form controls — cover outlined/filled Select root + selector + RangePicker.
 * antdv-next puts border on .ant-select-outlined / .ant-picker, not only selector.
 */
${root} .ant-input,
${root} .ant-input-affix-wrapper,
${root} .ant-input-number,
${root} .ant-input-number-affix-wrapper,
${root} .ant-select .ant-select-selector,
${root} .ant-select.ant-select-outlined,
${root} .ant-select.ant-select-filled,
${root} .ant-select.ant-select-borderless,
${root} .ant-picker,
${root} .ant-picker-range,
${root} .ant-picker-outlined,
${dark} .ant-input,
${dark} .ant-input-affix-wrapper,
${dark} .ant-input-number,
${dark} .ant-input-number-affix-wrapper,
${dark} .ant-select .ant-select-selector,
${dark} .ant-select.ant-select-outlined,
${dark} .ant-select.ant-select-filled,
${dark} .ant-select.ant-select-borderless,
${dark} .ant-picker,
${dark} .ant-picker-range,
${dark} .ant-picker-outlined {
  color: ${p} !important;
  outline: none !important;
  background: ${paper} !important;
  background-color: ${paper} !important;
  border: 2px solid ${p} !important;
  border-color: ${p} !important;
  border-style: solid !important;
  border-width: 2px !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}

/* kill double borders: outlined root keeps border, selector goes flat */
${root} .ant-select.ant-select-outlined .ant-select-selector,
${root} .ant-select.ant-select-filled .ant-select-selector,
${dark} .ant-select.ant-select-outlined .ant-select-selector,
${dark} .ant-select.ant-select-filled .ant-select-selector {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

${root} .ant-input-affix-wrapper .ant-input,
${root} .ant-input-number-input,
${root} .ant-picker-input > input,
${dark} .ant-input-affix-wrapper .ant-input,
${dark} .ant-input-number-input,
${dark} .ant-picker-input > input {
  color: ${p} !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
}

${root} .ant-input::placeholder,
${root} .ant-input-number-input::placeholder,
${root} .ant-select-selection-placeholder,
${root} .ant-picker-input > input::placeholder,
${dark} .ant-input::placeholder,
${dark} .ant-input-number-input::placeholder,
${dark} .ant-select-selection-placeholder,
${dark} .ant-picker-input > input::placeholder {
  color: rgba(57, 255, 20, 0.42) !important;
  opacity: 1;
}

${root} .ant-select-selection-item,
${root} .ant-select-selection-search-input,
${dark} .ant-select-selection-item,
${dark} .ant-select-selection-search-input {
  color: ${p} !important;
}

${root} .ant-select-arrow,
${root} .ant-select-clear,
${root} .ant-picker-suffix,
${root} .ant-picker-separator,
${dark} .ant-select-arrow,
${dark} .ant-select-clear,
${dark} .ant-picker-suffix,
${dark} .ant-picker-separator {
  color: ${p} !important;
}

/* hover */
${root} .ant-input:hover,
${root} .ant-input-affix-wrapper:not(.ant-input-affix-wrapper-disabled):hover,
${root} .ant-input-number:hover,
${root} .ant-select:not(.ant-select-disabled):hover .ant-select-selector,
${root} .ant-select.ant-select-outlined:not(.ant-select-disabled):hover,
${root} .ant-select.ant-select-filled:not(.ant-select-disabled):hover,
${root} .ant-picker:hover,
${root} .ant-picker-range:hover,
${dark} .ant-input:hover,
${dark} .ant-input-affix-wrapper:not(.ant-input-affix-wrapper-disabled):hover,
${dark} .ant-input-number:hover,
${dark} .ant-select:not(.ant-select-disabled):hover .ant-select-selector,
${dark} .ant-select.ant-select-outlined:not(.ant-select-disabled):hover,
${dark} .ant-select.ant-select-filled:not(.ant-select-disabled):hover,
${dark} .ant-picker:hover,
${dark} .ant-picker-range:hover {
  background-color: #071a08 !important;
  border-color: #7CFF6B !important;
}

/* focus / open — thin neon, no outer outline clip */
${root} .ant-input:focus,
${root} .ant-input-focused,
${root} .ant-input-affix-wrapper-focused,
${root} .ant-input-number-focused,
${root} .ant-select-focused .ant-select-selector,
${root} .ant-select-open .ant-select-selector,
${root} .ant-select-focused.ant-select-outlined,
${root} .ant-select-open.ant-select-outlined,
${root} .ant-select-focused.ant-select-filled,
${root} .ant-select-open.ant-select-filled,
${root} .ant-picker-focused,
${root} .ant-picker-range.ant-picker-focused,
${dark} .ant-input:focus,
${dark} .ant-input-focused,
${dark} .ant-input-affix-wrapper-focused,
${dark} .ant-input-number-focused,
${dark} .ant-select-focused .ant-select-selector,
${dark} .ant-select-open .ant-select-selector,
${dark} .ant-select-focused.ant-select-outlined,
${dark} .ant-select-open.ant-select-outlined,
${dark} .ant-select-focused.ant-select-filled,
${dark} .ant-select-open.ant-select-filled,
${dark} .ant-picker-focused,
${dark} .ant-picker-range.ant-picker-focused {
  outline: none !important;
  background-color: ${paper} !important;
  border-color: ${p} !important;
  box-shadow: ${glow} !important;
}

/* dropdown panels (teleported) */
${root} .ant-select-dropdown,
${root} .ant-cascader-dropdown,
${root} .ant-picker-dropdown .ant-picker-panel-container,
${dark} .ant-select-dropdown,
${dark} .ant-cascader-dropdown,
${dark} .ant-picker-dropdown .ant-picker-panel-container {
  color: ${p} !important;
  background: ${paper} !important;
  border: 2px solid ${p} !important;
  border-radius: 0 !important;
  box-shadow: ${glow} !important;
}
${root} .ant-select-item,
${root} .ant-select-item-option-content,
${dark} .ant-select-item,
${dark} .ant-select-item-option-content {
  color: ${p} !important;
}
${root} .ant-select-item-option-active:not(.ant-select-item-option-disabled),
${dark} .ant-select-item-option-active:not(.ant-select-item-option-disabled) {
  background: rgba(57, 255, 20, 0.12) !important;
}
${root} .ant-select-item-option-selected:not(.ant-select-item-option-disabled),
${dark} .ant-select-item-option-selected:not(.ant-select-item-option-disabled) {
  color: ${shell} !important;
  font-weight: 700 !important;
  background: ${p} !important;
}

${root} .ant-modal-content,
${root} .ant-notification-notice,
${root} .ant-tooltip .ant-tooltip-inner,
${dark} .ant-modal-content,
${dark} .ant-notification-notice,
${dark} .ant-tooltip .ant-tooltip-inner {
  color: ${p} !important;
  background: ${paper} !important;
  border: 2px solid ${p} !important;
  border-radius: 0 !important;
  box-shadow: ${glow} !important;
}
${root} .ant-modal-header,
${dark} .ant-modal-header {
  margin: 0 !important;
  color: ${p} !important;
  background: ${paper} !important;
  border-bottom: 2px solid ${p} !important;
}

/* selected menu: solid neon + dark ink (official ant menu selected) */
${root} .panda-menu,
${dark} .panda-menu {
  --menu-item-radius: 0px;
  --menu-item-active-color: ${shell};
  --menu-item-active-background-color: ${p};
  --menu-item-hover-color: ${p};
  --menu-item-hover-background-color: rgba(57, 255, 20, 0.12);
}
${root} .panda-menu .panda-menu-item.is-active,
${root} .panda-menu .is-active > .panda-menu-item,
${root} .panda-menu .is-active > .panda-sub-menu-content,
${dark} .panda-menu .panda-menu-item.is-active,
${dark} .panda-menu .is-active > .panda-menu-item,
${dark} .panda-menu .is-active > .panda-sub-menu-content {
  color: ${shell} !important;
  background: ${p} !important;
  border-radius: 0 !important;
  text-shadow: none !important;
}
${root} .panda-menu .panda-menu-item:hover,
${root} .panda-menu .panda-sub-menu-content:hover,
${dark} .panda-menu .panda-menu-item:hover,
${dark} .panda-menu .panda-sub-menu-content:hover {
  color: ${p} !important;
  background: rgba(57, 255, 20, 0.12) !important;
}

/* —— monitor pages: Card / Descriptions / Progress / Statistic / Drawer —— */
${root} .ant-card,
${root} .ant-card-body,
${root} .ant-card-head,
${root} .ant-pro-card,
${dark} .ant-card,
${dark} .ant-card-body,
${dark} .ant-card-head,
${dark} .ant-pro-card {
  color: ${p} !important;
  background: ${paper} !important;
  border: 2px solid color-mix(in srgb, ${p} 45%, transparent) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
${root} .ant-card-head,
${dark} .ant-card-head {
  border-bottom: 2px solid color-mix(in srgb, ${p} 35%, transparent) !important;
  min-height: 48px;
}
${root} .ant-card-head-title,
${root} .ant-card-extra,
${dark} .ant-card-head-title,
${dark} .ant-card-extra {
  color: ${p} !important;
}

${root} .ant-descriptions,
${root} .ant-descriptions-view,
${root} .ant-descriptions-item-label,
${root} .ant-descriptions-item-content,
${root} .ant-descriptions-row > th,
${root} .ant-descriptions-row > td,
${dark} .ant-descriptions,
${dark} .ant-descriptions-view,
${dark} .ant-descriptions-item-label,
${dark} .ant-descriptions-item-content,
${dark} .ant-descriptions-row > th,
${dark} .ant-descriptions-row > td {
  color: ${p} !important;
  background: ${paper} !important;
  border-color: color-mix(in srgb, ${p} 35%, transparent) !important;
}
${root} .ant-descriptions-bordered .ant-descriptions-item-label,
${dark} .ant-descriptions-bordered .ant-descriptions-item-label {
  color: rgba(57, 255, 20, 0.72) !important;
  background: ${shell} !important;
}
${root} .ant-descriptions-bordered .ant-descriptions-item-content,
${dark} .ant-descriptions-bordered .ant-descriptions-item-content {
  background: ${paper} !important;
}

${root} .ant-progress .ant-progress-text,
${dark} .ant-progress .ant-progress-text {
  color: ${p} !important;
  text-shadow: none !important;
}
${root} .ant-progress-circle .ant-progress-inner,
${dark} .ant-progress-circle .ant-progress-inner {
  background: transparent !important;
}
${root} .ant-statistic-title,
${dark} .ant-statistic-title {
  color: rgba(57, 255, 20, 0.55) !important;
}
${root} .ant-statistic-content,
${dark} .ant-statistic-content {
  color: ${p} !important;
}

${root} .ant-alert,
${dark} .ant-alert {
  color: ${p} !important;
  background: ${paper} !important;
  border: 2px solid color-mix(in srgb, ${p} 40%, transparent) !important;
  border-radius: 0 !important;
}
${root} .ant-alert-info,
${dark} .ant-alert-info {
  border-color: ${p} !important;
  background: rgba(57, 255, 20, 0.06) !important;
}
${root} .ant-alert-warning,
${dark} .ant-alert-warning {
  border-color: #FADB14 !important;
  background: rgba(250, 219, 20, 0.08) !important;
}
${root} .ant-alert-error,
${dark} .ant-alert-error {
  border-color: #FF4D4F !important;
  background: rgba(255, 77, 79, 0.08) !important;
}

${root} .ant-empty-description,
${dark} .ant-empty-description {
  color: rgba(57, 255, 20, 0.55) !important;
}
${root} .ant-drawer-content,
${root} .ant-drawer-header,
${root} .ant-drawer-body,
${dark} .ant-drawer-content,
${dark} .ant-drawer-header,
${dark} .ant-drawer-body {
  color: ${p} !important;
  background: ${paper} !important;
}
${root} .ant-drawer-header,
${dark} .ant-drawer-header {
  border-bottom: 2px solid color-mix(in srgb, ${p} 35%, transparent) !important;
}
${root} .ant-drawer-title,
${root} .ant-drawer-close,
${dark} .ant-drawer-title,
${dark} .ant-drawer-close {
  color: ${p} !important;
}

${root} .ant-table,
${root} .ant-table-container,
${root} .ant-table-content,
${root} .ant-table-tbody > tr > td,
${dark} .ant-table,
${dark} .ant-table-container,
${dark} .ant-table-content,
${dark} .ant-table-tbody > tr > td {
  color: ${p} !important;
  background: ${shell} !important;
  border-color: color-mix(in srgb, ${p} 28%, transparent) !important;
}
${root} .ant-table-thead > tr > th,
${dark} .ant-table-thead > tr > th {
  color: ${p} !important;
  background: ${paper} !important;
  border-color: color-mix(in srgb, ${p} 28%, transparent) !important;
}
${root} .ant-table-tbody > tr.ant-table-row:hover > td,
${dark} .ant-table-tbody > tr.ant-table-row:hover > td {
  background: rgba(57, 255, 20, 0.1) !important;
}

/* utility tiles used by metric cards */
${root} .bg-card,
${dark} .bg-card,
${root} .rounded-xl.border.bg-card,
${dark} .rounded-xl.border.bg-card,
${root} .rounded-xl.border.border-border.bg-card,
${dark} .rounded-xl.border.border-border.bg-card {
  color: ${p} !important;
  background-color: ${paper} !important;
  border-color: color-mix(in srgb, ${p} 40%, transparent) !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}

/* Progress dashboard trail / text */
${root} .ant-progress-circle .ant-progress-circle-trail,
${dark} .ant-progress-circle .ant-progress-circle-trail {
  stroke: color-mix(in srgb, ${p} 18%, transparent) !important;
}
${root} .ant-progress .ant-progress-text,
${dark} .ant-progress .ant-progress-text {
  color: ${p} !important;
  text-shadow: none !important;
}
${root} .bg-muted,
${dark} .bg-muted {
  background-color: ${shell} !important;
}
${root} .bg-background\\/50,
${root} .bg-background\\/30,
${dark} .bg-background\\/50,
${dark} .bg-background\\/30 {
  background-color: color-mix(in srgb, ${shell} 85%, ${p}) !important;
}
${root} .text-foreground,
${dark} .text-foreground {
  color: ${p} !important;
}
${root} .text-secondary-foreground,
${root} .text-secondary-foreground\\/70,
${dark} .text-secondary-foreground,
${dark} .text-secondary-foreground\\/70 {
  color: rgba(57, 255, 20, 0.62) !important;
}
${root} .border-border,
${dark} .border-border {
  border-color: color-mix(in srgb, ${p} 40%, transparent) !important;
}
${root} .text-muted-foreground,
${dark} .text-muted-foreground {
  color: rgba(57, 255, 20, 0.45) !important;
}
${root} .text-red-400,
${dark} .text-red-400 {
  color: #FF6B6B !important;
}
${root} .text-green-400,
${dark} .text-green-400 {
  color: ${p} !important;
}

/* key detail pre blocks */
${root} pre,
${root} .font-mono,
${dark} pre,
${dark} .font-mono {
  color: ${p};
}
${root} .bg-\\[\\#1e1e1e\\],
${dark} .bg-\\[\\#1e1e1e\\] {
  color: ${p} !important;
  background: ${shell} !important;
  border: 1px solid color-mix(in srgb, ${p} 30%, transparent);
}
`;
}

/** Force official geek seeds / components after night recipe compile. */
function enrichGeekPack(base: SkinPack): SkinPack {
  const p = '#39FF14';
  const shell = '#030603';
  const paper = '#051105';

  return {
    ...base,
    id: 'geek',
    label: base.label || '极客',
    forceLight: false,
    preferences: {
      ...base.preferences,
      theme: {
        ...base.preferences.theme,
        mode: 'dark',
        radius: '0',
        builtinType: 'custom',
        colorPrimary: 'hsl(111 100% 54%)',
        colorDestructive: 'hsl(0 85% 65%)',
        colorSuccess: 'hsl(111 100% 54%)',
        colorWarning: 'hsl(54 96% 53%)',
        semiDarkHeader: false,
        semiDarkSidebar: false,
        semiDarkSidebarSub: false,
      },
    },
    antd: {
      token: {
        ...base.antd?.token,
        borderRadius: 0,
        borderRadiusLG: 0,
        borderRadiusSM: 0,
        borderRadiusXS: 0,
        colorPrimary: p,
        colorInfo: p,
        colorSuccess: p,
        colorWarning: '#FADB14',
        colorError: '#FF4D4F',
        colorText: p,
        colorTextBase: p,
        colorTextSecondary: 'rgba(57, 255, 20, 0.72)',
        colorTextPlaceholder: 'rgba(57, 255, 20, 0.45)',
        colorBgBase: shell,
        colorBgContainer: paper,
        colorBgElevated: paper,
        colorBgLayout: shell,
        colorBorder: p,
        colorBorderSecondary: 'rgba(57, 255, 20, 0.35)',
        colorPrimaryBg: 'rgba(57, 255, 20, 0.12)',
        colorPrimaryBgHover: 'rgba(57, 255, 20, 0.18)',
        colorPrimaryBorder: p,
        colorPrimaryBorderHover: '#7CFF6B',
        colorPrimaryHover: '#7CFF6B',
        colorPrimaryActive: '#2BD90F',
        colorPrimaryText: p,
        controlHeight: 34,
        controlHeightSM: 26,
        controlHeightLG: 40,
        lineWidth: 2,
        lineWidthBold: 2,
        controlOutline: 'transparent',
        controlOutlineWidth: 0,
        controlItemBgActive: 'rgba(57, 255, 20, 0.2)',
        controlItemBgHover: 'rgba(57, 255, 20, 0.12)',
      },
      components: {
        ...base.antd?.components,
        Layout: {
          bodyBg: shell,
          footerBg: shell,
          headerBg: paper,
          headerColor: p,
          siderBg: shell,
          triggerBg: paper,
          triggerColor: p,
        },
        Menu: {
          activeBarBorderWidth: 0,
          itemBg: 'transparent',
          subMenuItemBg: 'transparent',
          itemHoverBg: 'rgba(57, 255, 20, 0.12)',
          itemSelectedBg: p,
          itemSelectedColor: shell,
          darkItemBg: 'transparent',
          darkItemColor: 'rgba(57, 255, 20, 0.72)',
          darkItemHoverBg: 'rgba(57, 255, 20, 0.12)',
          darkItemHoverColor: p,
          darkItemSelectedBg: p,
          darkItemSelectedColor: shell,
          darkSubMenuItemBg: 'transparent',
          darkPopupBg: shell,
          darkGroupTitleColor: 'rgba(57, 255, 20, 0.45)',
        },
        Button: {
          borderRadius: 0,
          borderRadiusLG: 0,
          borderRadiusSM: 0,
          primaryShadow: 'none',
          defaultShadow: 'none',
          dangerShadow: 'none',
        },
        Input: {
          borderRadius: 0,
          activeShadow: 'none',
          errorActiveShadow: 'none',
          colorBgContainer: paper,
          activeBorderColor: p,
          hoverBorderColor: '#7CFF6B',
        },
        InputNumber: {
          borderRadius: 0,
          activeShadow: 'none',
          handleBorderColor: p,
        },
        Select: {
          borderRadius: 0,
          selectorBg: paper,
          colorBgContainer: paper,
          optionSelectedBg: 'rgba(57, 255, 20, 0.2)',
          optionActiveBg: 'rgba(57, 255, 20, 0.12)',
          activeBorderColor: p,
          hoverBorderColor: '#7CFF6B',
        },
        DatePicker: {
          borderRadius: 0,
          activeBorderColor: p,
          hoverBorderColor: '#7CFF6B',
          cellHoverBg: 'rgba(57, 255, 20, 0.12)',
          cellActiveWithRangeBg: 'rgba(57, 255, 20, 0.2)',
        },
        Modal: {
          borderRadiusLG: 0,
          contentBg: paper,
          headerBg: paper,
          boxShadow: 'none',
        },
        Card: {
          borderRadiusLG: 0,
          colorBgContainer: shell,
        },
        Table: {
          borderRadius: 0,
          headerBg: paper,
          headerColor: p,
          rowHoverBg: 'rgba(57, 255, 20, 0.1)',
        },
        Dropdown: {
          borderRadiusLG: 0,
          colorBgElevated: paper,
          controlItemBgHover: 'rgba(57, 255, 20, 0.12)',
          controlItemBgActive: 'rgba(57, 255, 20, 0.2)',
        },
        Popover: {
          borderRadiusLG: 0,
          colorBgElevated: paper,
        },
        Tooltip: {
          borderRadius: 0,
          colorBgSpotlight: paper,
        },
        Notification: {
          colorSuccessBg: 'rgba(57, 255, 20, 0.08)',
          colorErrorBg: 'rgba(255, 77, 79, 0.12)',
          colorInfoBg: 'rgba(57, 255, 20, 0.08)',
          colorWarningBg: 'rgba(250, 219, 20, 0.12)',
        },
        Progress: {
          circleTextColor: p,
          defaultColor: p,
          remainingColor: 'rgba(57, 255, 20, 0.18)',
        },
        Tag: {
          borderRadiusSM: 0,
        },
        Checkbox: {
          borderRadiusSM: 0,
          colorBgContainer: paper,
        },
        Radio: {
          colorBgContainer: paper,
        },
        Pagination: {
          borderRadius: 0,
          itemActiveBg: 'rgba(57, 255, 20, 0.16)',
        },
        Drawer: {
          colorBgElevated: paper,
        },
        Tabs: {
          itemSelectedColor: p,
          inkBarColor: p,
        },
      },
    },
    chromeCss: `${base.chromeCss || ''}\n${buildGeekNeonChrome()}`,
    dashboard: {
      chartPalette: [
        '#39FF14',
        '#7CFF6B',
        '#FADB14',
        '#00D4AA',
        '#88FF88',
        '#FF4D4F',
      ],
      danger: '#FF4D4F',
      metrics: [
        '#39FF14',
        '#7CFF6B',
        '#FADB14',
        '#00D4AA',
        '#88FF88',
        '#FF4D4F',
      ],
      primary: p,
      secondary: '#7CFF6B',
      stroke: paper,
      success: p,
      warning: '#FADB14',
    },
  };
}

export { buildGeekNeonChrome, enrichGeekPack };
