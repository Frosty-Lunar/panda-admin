import type { MenuApi } from '#/api/core/menu';

import { useAccessStore, useUserStore } from '@panda/stores';

import { getAccessCodesApi, getAllMenusApi } from '#/api';

import { generateAccess } from './access';
import { resetRoutes, router } from './index';
import { writeMenuCache } from './menu-cache';
import { accessRoutes } from './routes';

export async function refreshAccessState(options?: {
  /** 调用方已拿到最新菜单时传入，避免重复请求 */
  menus?: MenuApi.SystemMenuTree[];
}) {
  const accessStore = useAccessStore();
  const userStore = useUserStore();
  const userRoles = userStore.userInfo?.roles ?? [];

  resetRoutes();
  accessStore.setIsAccessChecked(false);

  const [accessCodes, menus] = await Promise.all([
    getAccessCodesApi(),
    options?.menus ?? getAllMenusApi(),
  ]);
  const { accessibleMenus, accessibleRoutes } = await generateAccess({
    roles: userRoles,
    router,
    routes: accessRoutes,
    menus,
  });

  accessStore.setAccessCodes(accessCodes);
  accessStore.setAccessMenus(accessibleMenus);
  accessStore.setAccessRoutes(accessibleRoutes);
  accessStore.setIsAccessChecked(true);
  writeMenuCache(String(userStore.userInfo?.userId), menus);
}
