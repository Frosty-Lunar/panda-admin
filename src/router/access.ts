import type {
  ComponentRecordType,
  GenerateMenuAndRoutesOptions,
} from '@panda/types';

import type { MenuApi } from '#/api/core/menu';

import { generateAccessible } from '@panda/access';
import { preferences } from '@panda/preferences';
import { convertServerMenuToRouteRecordStringComponent } from '@panda/utils';

import { BasicLayout, IFrameView } from '#/layouts';

const forbiddenComponent = () => import('#/views/_core/fallback/forbidden.vue');

async function generateAccess(
  options: GenerateMenuAndRoutesOptions & { menus: MenuApi.SystemMenuTree[] },
) {
  const pageMap: ComponentRecordType = import.meta.glob('../views/**/*.vue');

  const layoutMap: ComponentRecordType = {
    BasicLayout,
    IFrameView,
  };

  return await generateAccessible(preferences.app.accessMode, {
    ...options,
    fetchMenuListAsync: async () =>
      convertServerMenuToRouteRecordStringComponent(
        options.menus,
        preferences.app.locale,
      ),
    // 可以指定没有权限跳转403页面
    forbiddenComponent,
    // 如果 route.meta.menuVisibleWithForbidden = true
    layoutMap,
    pageMap,
  });
}

export { generateAccess };
