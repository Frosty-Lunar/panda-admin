import type { Router } from 'vue-router';

import { LOGIN_PATH } from '@panda/constants';
import { preferences } from '@panda/preferences';
import { useAccessStore, useUserStore } from '@panda/stores';
import { startProgress, stopProgress } from '@panda/utils';

import { message } from '@panda-core/shadcn-ui';

import { getAllMenusApi } from '#/api';
import { hydrateUiPreferences } from '#/cloud-ui-preferences';
import { $t } from '#/locales';
import { accessRoutes, coreRouteNames } from '#/router/routes';
import { useAuthStore } from '#/store';

import { generateAccess } from './access';
import { readMenuCache, writeMenuCache } from './menu-cache';
import { resolveHomePath, resolvePostAccessPath } from './resolve-home-path';
const MENU_LOADING_DELAY = 300;

/** 冷启动：菜单请求超过 300ms 才提示，避免每次刷新都闪一下 */
async function fetchMenusWithLoading() {
  let toastId: number | string | undefined;
  const timer = setTimeout(() => {
    toastId = message.loading({
      content: `${$t('common.loadingMenu')}...`,
    });
  }, MENU_LOADING_DELAY);
  try {
    return await getAllMenusApi();
  } finally {
    clearTimeout(timer);
    if (toastId !== undefined) {
      message.destroy(toastId);
    }
  }
}

/** 缓存命中后后台校验；菜单有变化才重建路由 */
async function revalidateMenus(userId: string, roles: string[], r: Router) {
  try {
    const freshMenus = await getAllMenusApi();
    if (JSON.stringify(readMenuCache(userId)) === JSON.stringify(freshMenus)) {
      return;
    }
    writeMenuCache(userId, freshMenus);
    const { accessibleMenus, accessibleRoutes } = await generateAccess({
      roles,
      router: r,
      routes: accessRoutes,
      menus: freshMenus,
    });
    const accessStore = useAccessStore();
    accessStore.setAccessMenus(accessibleMenus);
    accessStore.setAccessRoutes(accessibleRoutes);
    const current = r.currentRoute.value;
    if (current.name && !r.hasRoute(current.name)) {
      const safePath = resolveHomePath(
        r,
        useUserStore().userInfo?.homePath,
        accessibleMenus,
        preferences.app.defaultHomePath,
      );
      if (safePath && safePath !== current.fullPath) {
        await r.replace(safePath);
      }
    }
  } catch {
    // 校验失败保留缓存菜单，不阻塞已渲染的页面
  }
}

/**
 * 通用守卫配置
 * @param router
 */
function setupCommonGuard(router: Router) {
  // 记录已经加载的页面
  const loadedPaths = new Set<string>();

  router.beforeEach((to) => {
    to.meta.loaded = loadedPaths.has(to.path);

    // 页面加载进度条
    if (!to.meta.loaded && preferences.transition.progress) {
      void startProgress();
    }
    return true;
  });

  router.afterEach((to) => {
    // 记录页面是否加载,如果已经加载，后续的页面切换动画等效果不在重复执行

    loadedPaths.add(to.path);

    // 关闭页面加载进度条
    if (preferences.transition.progress) {
      void stopProgress();
    }
  });
}

/**
 * 权限访问守卫配置
 * @param router
 */
function setupAccessGuard(router: Router) {
  router.beforeEach(async (to, from) => {
    const accessStore = useAccessStore();
    const userStore = useUserStore();
    const authStore = useAuthStore();

    // 基本路由，这些路由不需要进入权限拦截
    if (coreRouteNames.includes(to.name)) {
      if (to.path === LOGIN_PATH && accessStore.accessToken) {
        // 已登录访问登录页：优先 redirect，否则走 home（路由尚未生成时用 homePath 字符串）
        const target =
          (to.query?.redirect as string) ||
          userStore.userInfo?.homePath ||
          preferences.app.defaultHomePath;
        return decodeURIComponent(target);
      }
      return true;
    }

    // accessToken 检查
    if (!accessStore.accessToken) {
      // 明确声明忽略权限访问权限，则可以访问
      if (to.meta.ignoreAccess) {
        return true;
      }

      // 没有访问权限，跳转登录页面
      if (to.fullPath !== LOGIN_PATH) {
        return {
          path: LOGIN_PATH,
          // 如不需要，直接删除 query
          query:
            to.fullPath === preferences.app.defaultHomePath
              ? {}
              : { redirect: encodeURIComponent(to.fullPath) },
          // 携带当前跳转的页面，登录后重新跳转该页面
          replace: true,
        };
      }
      return to;
    }

    // 是否已经生成过动态路由
    if (accessStore.isAccessChecked) {
      // 已生成路由仍落到全局 404（清缓存 / 错误 home）→ 回首个菜单
      if (to.name === 'FallbackNotFound') {
        const safePath = resolveHomePath(
          router,
          userStore.userInfo?.homePath,
          accessStore.accessMenus,
          preferences.app.defaultHomePath,
        );
        if (safePath && safePath !== to.fullPath) {
          return { path: safePath, replace: true };
        }
      }
      return true;
    }

    // 生成路由表：优先用本地缓存同步注册，后台再校验
    const userInfo = userStore.userInfo || (await authStore.fetchUserInfo());
    // 云端偏好在 restoreCache 后立即生效，不阻塞首屏
    void hydrateUiPreferences(userInfo.userId);
    const userRoles = [...(userInfo.roles ?? [])];
    const userId = userInfo.userId;
    const cachedMenus = readMenuCache(userId);

    let menus = cachedMenus;
    if (!menus) {
      menus = await fetchMenusWithLoading();
      writeMenuCache(userId, menus);
    }

    // 生成菜单和路由
    const { accessibleMenus, accessibleRoutes } = await generateAccess({
      roles: userRoles,
      router,
      routes: accessRoutes,
      menus,
    });

    // 保存菜单信息和路由信息
    accessStore.setAccessMenus(accessibleMenus);
    accessStore.setAccessRoutes(accessibleRoutes);
    accessStore.setIsAccessChecked(true);

    if (cachedMenus) {
      void revalidateMenus(userInfo.userId, userRoles, router);
    }

    // 动态路由刚注册时，首次直达的路径此前可能预匹配到全局 404。
    // 注册完成后必须重新解析原始目标；仅在它仍无效时才回退到重定向或首页。
    const safePath = resolvePostAccessPath(
      router,
      to.fullPath,
      (from.query.redirect as string) || userInfo.homePath,
      accessibleMenus,
      preferences.app.defaultHomePath,
    );

    return {
      ...router.resolve(safePath),
      replace: true,
    };
  });
}

/**
 * 项目守卫配置
 * @param router
 */
function createRouterGuard(router: Router) {
  /** 通用 */
  setupCommonGuard(router);
  /** 权限访问 */
  setupAccessGuard(router);
}

export { createRouterGuard };
