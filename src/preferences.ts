import {
  appCopyrightPreferences,
  defineOverridesPreferences,
  definePreferencesExtension,
} from '@panda/preferences';
import { listSkins } from '@panda/skins';

import { factorySkin } from './active-skin';

/**
 * Factory skin from env (see active-skin.ts).
 * DEV lab can preview other packs without changing VITE_APP_SKIN.
 * Permanent switch: set VITE_APP_SKIN + bump VITE_APP_NAMESPACE.
 *
 * Merge order (initPreferences): skin+app overrides → framework defaults → user cache wins on top.
 */
export const overridesPreferences = defineOverridesPreferences({
  theme: {
    ...factorySkin.preferences.theme,
    // 全局默认日间模式（用户仍可在偏好设置中切换深色）
    mode: 'light',
  },
  app: {
    accessMode: 'backend',
    /**
     * 双 token 模式：accessToken 短时效，401 时用 refreshToken 无感换新
     * （后端 /auth/refresh，见 api/request.ts 的 doRefreshToken）。
     */
    enableRefreshToken: true,
    /**
     * 首页以服务端 /auth/info.homePath 为准（由 system_menu 推导）。
     * 此处仅作「菜单为空 / 路由尚未生成」时的兜底，禁止使用框架默认 /dashboard。
     * 与后端 AdminAuthServiceImpl.resolveHomePath 空树兜底保持一致。
     */
    defaultHomePath: '/analytics',
    name: import.meta.env.VITE_APP_TITLE,
  },
  /**
   * 通用品牌标识（不绑皮肤色板）：
   * - logo.svg：亮侧栏 / soft 奶油底
   * - logo-dark.svg：暗侧栏略提亮
   * 熊猫图形保持黑白中性色，主色偏好只影响加载状态，不改变品牌识别
   */
  logo: {
    enable: true,
    fit: 'contain',
    logoMode: 'icon',
    showText: true,
    source: '/logo.svg',
    sourceDark: '/logo-dark.svg',
  },
  copyright: appCopyrightPreferences,
});

export const preferencesExtension = definePreferencesExtension({
  tabLabel: 'page.uiPreferences.skinTab',
  title: 'page.uiPreferences.skinTitle',
  fields: [
    {
      key: 'skinId',
      component: 'select',
      label: 'page.uiPreferences.skinTitle',
      defaultValue: factorySkin.id,
      options: listSkins().map((skin) => ({
        label: skin.label,
        value: skin.id,
      })),
    },
  ],
});

export { factorySkin };
