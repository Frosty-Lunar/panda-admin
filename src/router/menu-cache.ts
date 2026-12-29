import type { MenuApi } from '#/api/core/menu';

import { preferences } from '@panda/preferences';

const MENU_CACHE_PREFIX = 'panda:menu-tree:v1:';

/**
 * 刷新后先用缓存菜单同步注册路由，避免首屏等待 `/menu/getSystemMenuTree`；
 * 缓存按账号与语言隔离，后台校验发现变化时重写。
 */
function menuCacheKey(userId: string) {
  return `${MENU_CACHE_PREFIX}${userId}:${preferences.app.locale}`;
}

function readMenuCache(userId: string): MenuApi.SystemMenuTree[] | null {
  try {
    const raw = localStorage.getItem(menuCacheKey(userId));
    return raw ? (JSON.parse(raw) as MenuApi.SystemMenuTree[]) : null;
  } catch {
    return null;
  }
}

function writeMenuCache(userId: string, menus: MenuApi.SystemMenuTree[]) {
  try {
    localStorage.setItem(menuCacheKey(userId), JSON.stringify(menus));
  } catch {
    // 存储不可用时只丢失缓存，不影响本次会话
  }
}

export { readMenuCache, writeMenuCache };
