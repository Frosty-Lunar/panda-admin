import type { RouteRecordStringComponent } from '@panda-core/typings';

import { mapTree } from '@panda-core/shared/utils';

interface ServerMenu {
  activePath?: string;
  affix?: boolean;
  alwaysShow?: boolean;
  badge?: string;
  badgeType?: 'dot' | 'normal';
  children?: ServerMenu[];
  component?: string;
  componentName?: string;
  groupCode?: string;
  hideBreadcrumb?: boolean;
  icon?: string;
  iframeSrc?: string;
  keepAlive?: boolean;
  link?: string;
  name: string;
  path: string;
  redirect?: string;
  sort?: number;
  titleEn?: string;
  titleZhCn?: string;
  visible?: boolean;
}

function normalizeMenuComponent(menu: ServerMenu) {
  if (menu.iframeSrc || menu.link) {
    return 'IFrameView';
  }

  const { component } = menu;
  if (!component) {
    return 'BasicLayout';
  }

  if (component === 'BasicLayout' || component === 'IFrameView') {
    return component;
  }

  return component.startsWith('/') ? component : `/${component}`;
}

function resolveMenuTitle(menu: ServerMenu, locale?: string) {
  if ((locale || '').startsWith('zh')) {
    return menu.titleZhCn || menu.titleEn || menu.name;
  }
  return menu.titleEn || menu.titleZhCn || menu.name;
}

/** 父 path + 子 path → 绝对 redirect，避免相对子 path 在 Root 下解析错 */
function joinRoutePath(parent: string, child?: string) {
  if (!child) return undefined;
  if (child.startsWith('/')) return child;
  if (!parent || parent === '/') return `/${child}`;
  return `${parent.replace(/\/$/, '')}/${child}`;
}

function convertServerMenuToRouteRecordStringComponent<T extends ServerMenu>(
  menus: T[],
  locale?: string,
): RouteRecordStringComponent[] {
  return mapTree(menus, (menu) => {
    const {
      activePath,
      affix,
      alwaysShow,
      badge,
      badgeType,
      children,
      componentName,
      groupCode,
      hideBreadcrumb,
      icon,
      iframeSrc,
      keepAlive,
      link,
      name,
      path,
      redirect,
      sort,
      visible,
    } = menu;
    const title = resolveMenuTitle(menu, locale);

    return {
      name: componentName || name,
      path,
      component: normalizeMenuComponent(menu),
      redirect: redirect || joinRoutePath(path, children?.[0]?.path),
      meta: {
        title,
        icon,
        // Backend often stores empty string; do not block route.path fallback.
        activePath: activePath || undefined,
        affixTab: affix,
        affixTabOrder: affix ? (sort ?? 0) : undefined,
        badge,
        badgeType,
        groupCode: groupCode || undefined,
        hideInBreadcrumb: hideBreadcrumb,
        hideInMenu: visible === false,
        hideChildrenInMenu:
          alwaysShow === false && (children?.length ?? 0) <= 1,
        iframeSrc,
        keepAlive,
        link: link || undefined,
        order: sort ?? 0,
      },
      children: children || [],
    } as RouteRecordStringComponent;
  });
}

export { convertServerMenuToRouteRecordStringComponent };
