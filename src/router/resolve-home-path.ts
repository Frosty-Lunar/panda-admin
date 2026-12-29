import type { Router } from 'vue-router';

import type { MenuRecordRaw } from '@panda/types';

/** 框架遗留默认，backend 菜单模式下几乎总是 404 */
const FORBIDDEN_HOME_PATHS = new Set(['/dashboard', '/dashboard/']);

/**
 * 从菜单树取第一个可落地叶子 path（跳过 catch-all / 空 path / 框架无效 home）。
 * 菜单来自库表 system_menu（经后端 getSystemMenuTree）。
 */
function findFirstMenuPath(menus: MenuRecordRaw[] = []): string | undefined {
  for (const menu of menus) {
    if (menu.children?.length) {
      const child = findFirstMenuPath(menu.children);
      if (child) return child;
    }
    if (
      menu.path &&
      !menu.path.includes('*') &&
      !FORBIDDEN_HOME_PATHS.has(menu.path)
    ) {
      return menu.path;
    }
  }
}

/**
 * 判断 path 是否会落到全局 404（FallbackNotFound）。
 */
function isFallbackNotFound(router: Router, path: string): boolean {
  try {
    const resolved = router.resolve(path);
    if (resolved.matched.length === 0) return true;
    const last = resolved.matched[resolved.matched.length - 1];
    return last?.name === 'FallbackNotFound';
  } catch {
    return true;
  }
}

function normalizeCandidate(path?: string): string {
  if (!path) return '';
  try {
    return decodeURIComponent(path).trim();
  } catch {
    return path.trim();
  }
}

/**
 * 登录后 / 动态路由生成后解析安全首页：
 * 1. preferred（后端 homePath / redirect，来自库菜单）
 * 2. 当前权限菜单树首个叶子（同样来自库）
 * 3. defaultHomePath（仅菜单全空时的兜底，禁止依赖 /dashboard）
 */
function resolveHomePath(
  router: Router,
  preferred: string | undefined,
  menus: MenuRecordRaw[],
  defaultHomePath: string,
): string {
  const preferredPath = normalizeCandidate(preferred);
  const menuHome = findFirstMenuPath(menus);
  const fallback = normalizeCandidate(defaultHomePath);

  const candidates = [
    preferredPath && !FORBIDDEN_HOME_PATHS.has(preferredPath)
      ? preferredPath
      : '',
    menuHome,
    fallback && !FORBIDDEN_HOME_PATHS.has(fallback) ? fallback : '',
    // 菜单有数据时绝不回退到 /dashboard
    menuHome,
  ].filter(Boolean) as string[];

  for (const path of candidates) {
    if (!isFallbackNotFound(router, path)) {
      return path;
    }
  }

  return menuHome || fallback || '/';
}

/**
 * 动态路由注册后优先恢复首次请求的地址。
 * 首次直达后端菜单路由时，Vue Router 预匹配的是 FallbackNotFound；
 * 不能因为该预匹配结果而丢弃用户原本请求的路径。
 */
function resolvePostAccessPath(
  router: Router,
  requestedPath: string | undefined,
  preferred: string | undefined,
  menus: MenuRecordRaw[],
  defaultHomePath: string,
): string {
  const requested = normalizeCandidate(requestedPath);
  if (requested && !isFallbackNotFound(router, requested)) {
    return requested;
  }
  return resolveHomePath(router, preferred, menus, defaultHomePath);
}

export {
  findFirstMenuPath,
  isFallbackNotFound,
  resolveHomePath,
  resolvePostAccessPath,
};
